'use client';

import React, { useState } from 'react';
import { Table, Button, Modal, Form, Badge, Card } from 'react-bootstrap';
import { toast } from 'sonner';
import api from "@/app/lib/api";
import useSWR, { mutate } from 'swr';
import { fetcher } from "@/app/lib/swr-config";
import { useAuth } from "@/app/providers/AuthProvider";

const PERMISSION_SECTIONS = [
    { key: 'dashboard', label: 'Dashboard' }, { key: 'menu', label: 'Menu' },
    { key: 'heroSection', label: 'About Section' }, { key: 'tags', label: 'Tags' },
    { key: 'authors', label: 'Author' }, { key: 'ads', label: 'Ads' },
    { key: 'design', label: 'Design' }, { key: 'news', label: 'News Sections' },
    { key: 'gallery', label: 'Photo Gallery' },
    { key: 'pageLayout', label: 'PageLayout' }, { key: 'users', label: 'User Management' },
];

const DEFAULT_PERMISSIONS = {};
PERMISSION_SECTIONS.forEach(s => { DEFAULT_PERMISSIONS[s.key] = { view: false, edit: false, delete: false }; });
DEFAULT_PERMISSIONS.dashboard = { view: true, edit: false, delete: false };

const mergePermissions = (source) => {
    const merged = JSON.parse(JSON.stringify(DEFAULT_PERMISSIONS));
    if (!source || typeof source !== 'object') return merged;
    PERMISSION_SECTIONS.forEach(s => {
        if (source[s.key]) {
            merged[s.key] = {
                view: !!source[s.key].view,
                edit: !!source[s.key].edit,
                delete: !!source[s.key].delete
            };
        }
    });
    return merged;
};

const UsersListClient = ({ initialUsers, isAdmin, isSuperAdmin }) => {
    const { user } = useAuth();
    const { data: meData } = useSWR(isAdmin ? '/auth/me' : null, fetcher, { revalidateOnFocus: false });
    const activeUser = meData?.user || user;
    const superAdmin = isSuperAdmin || activeUser?.role === 'superadmin';
    const canEdit = superAdmin || !!activeUser?.permissions?.users?.edit;
    const canDelete = superAdmin || !!activeUser?.permissions?.users?.delete;

    const swrKey = isAdmin ? '/users' : null;
    const { data: swrData, error, isLoading: loading } = useSWR(swrKey, fetcher, {
        fallbackData: { users: initialUsers },
        keepPreviousData: true
    });

    // Fetch custom roles
    const { data: rolesData } = useSWR(superAdmin ? '/roles' : null, fetcher);
    const roles = rolesData?.roles || [];

    const users = swrData?.users || [];
    const [saving, setSaving] = useState(false);
    const [modals, setModals] = useState({ create: false, edit: false, reset: false, delete: false });
    const [selectedUser, setSelectedUser] = useState(null);
    const [forms, setForms] = useState({ 
        create: { username: '', email: '', phone: '', password: '', role: 'editor', roleId: '', isAdmin: true, customizePermissions: false, permissions: mergePermissions() },
        edit: { username: '', email: '', phone: '', role: 'editor', roleId: '', isActive: true, customizePermissions: false, permissions: mergePermissions() },
        reset: ''
    });

    const refreshData = () => mutate(swrKey);

    const handlePermissionChange = (formType, sectionKey, actionKey) => {
        const currentForm = forms[formType];
        const currentSecPerm = currentForm.permissions?.[sectionKey] || { view: false, edit: false, delete: false };
        const nextValue = !currentSecPerm[actionKey];
        const newSecPerm = { ...currentSecPerm, [actionKey]: nextValue };

        if ((actionKey === 'edit' || actionKey === 'delete') && nextValue) {
            newSecPerm.view = true;
        }
        if (actionKey === 'view' && !nextValue) {
            newSecPerm.edit = false;
            newSecPerm.delete = false;
        }

        setForms({
            ...forms,
            [formType]: {
                ...currentForm,
                permissions: {
                    ...currentForm.permissions,
                    [sectionKey]: newSecPerm
                }
            }
        });
    };

    const setAllPermissions = (formType, type) => {
        const currentForm = forms[formType];
        const updatedPerms = {};
        PERMISSION_SECTIONS.forEach(s => {
            if (type === 'all_view') updatedPerms[s.key] = { view: true, edit: false, delete: false };
            else if (type === 'all_full') updatedPerms[s.key] = { view: true, edit: true, delete: true };
            else updatedPerms[s.key] = { view: false, edit: false, delete: false };
        });
        if (type !== 'none') {
            updatedPerms.dashboard = { view: true, edit: false, delete: false };
        }
        setForms({
            ...forms,
            [formType]: { ...currentForm, permissions: updatedPerms }
        });
    };

    const handleRoleSelectChange = (formType, roleIdValue) => {
        const matchedRole = roles.find(r => String(r.id) === String(roleIdValue));
        const nextPermissions = matchedRole?.permissions ? mergePermissions(matchedRole.permissions) : mergePermissions();
        setForms({
            ...forms,
            [formType]: {
                ...forms[formType],
                roleId: roleIdValue,
                permissions: nextPermissions
            }
        });
    };

    const renderPermissionsEditor = (formType) => {
        const currentForm = forms[formType];
        return (
            <div className="mt-3 pt-2 border-top">
                <Form.Check
                    type="switch"
                    id={`${formType}-customize-perms`}
                    label="Configure User Permissions"
                    className="fw-semibold mb-2"
                    checked={!!currentForm.customizePermissions}
                    onChange={e => setForms({ ...forms, [formType]: { ...currentForm, customizePermissions: e.target.checked } })}
                />
                {currentForm.customizePermissions && (
                    <>
                        <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="small text-muted">Override or set individual section permissions</span>
                            <div className="btn-group btn-group-sm">
                                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setAllPermissions(formType, 'all_view')}>All View</button>
                                <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setAllPermissions(formType, 'all_full')}>Full Access</button>
                                <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => setAllPermissions(formType, 'none')}>Clear</button>
                            </div>
                        </div>
                        <Table bordered size="sm" className="mb-0">
                            <thead className="table-light">
                                <tr>
                                    <th>Section Name</th>
                                    <th className="text-center">View</th>
                                    <th className="text-center">Edit</th>
                                    <th className="text-center">Delete</th>
                                </tr>
                            </thead>
                            <tbody>
                                {PERMISSION_SECTIONS.map(s => {
                                    const perms = currentForm.permissions?.[s.key] || { view: false, edit: false, delete: false };
                                    return (
                                        <tr key={s.key}>
                                            <td className="align-middle fw-medium">{s.label}</td>
                                            <td className="text-center">
                                                <Form.Check checked={!!perms.view} onChange={() => handlePermissionChange(formType, s.key, 'view')} />
                                            </td>
                                            <td className="text-center">
                                                <Form.Check checked={!!perms.edit} onChange={() => handlePermissionChange(formType, s.key, 'edit')} />
                                            </td>
                                            <td className="text-center">
                                                <Form.Check checked={!!perms.delete} onChange={() => handlePermissionChange(formType, s.key, 'delete')} />
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </Table>
                    </>
                )}
            </div>
        );
    };

    const handleAction = async (type, payload) => {
        setSaving(true);
        try {
            if (type === 'create') {
                const data = { ...payload };
                if (!data.customizePermissions) delete data.permissions;
                delete data.customizePermissions;
                if (!data.roleId) delete data.roleId;
                else data.roleId = Number(data.roleId);
                await api.post('/users', data);
            }
            else if (type === 'edit') {
                const data = { ...payload };
                if (!data.customizePermissions) delete data.permissions;
                delete data.customizePermissions;
                if (!data.roleId) data.roleId = null;
                else data.roleId = Number(data.roleId);
                await api.put(`/users/${selectedUser.id}`, data);
            }
            else if (type === 'reset') await api.put(`/users/${selectedUser.id}/reset-password`, { newPassword: payload });
            else if (type === 'delete') await api.delete(`/users/${selectedUser.id}`);
            
            toast.success("Success");
            setModals({ create: false, edit: false, reset: false, delete: false });
            refreshData();
        } catch (err) { toast.error(err.response?.data?.message || "Operation failed"); }
        finally { setSaving(false); }
    };

    if (!isAdmin) return <div className="p-4 text-center"><h4>Access Denied</h4></div>;

    return (
        <div className="container mt-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h4>User Management</h4>
                {canEdit && (
                    <Button
                        variant="success"
                        onClick={() => {
                            setForms({
                                ...forms,
                                create: { username: '', email: '', phone: '', password: '', role: 'editor', roleId: '', isAdmin: true, customizePermissions: false, permissions: mergePermissions() }
                            });
                            setModals({ ...modals, create: true });
                        }}
                    >
                        + Create User
                    </Button>
                )}
            </div>

            <Card className="shadow-sm">
                <Card.Body className="p-0">
                    <Table responsive hover className="mb-0">
                        <thead className="table-dark">
                            <tr><th>#</th><th>Username</th><th>Email</th><th>Role</th><th>Status</th><th className="text-center">Actions</th></tr>
                        </thead>
                        <tbody>
                            {users.map((u, i) => (
                                <tr key={u.id}>
                                    <td>{i + 1}</td>
                                    <td className="fw-bold">{u.username}</td>
                                    <td>{u.email}</td>
                                    <td>
                                        <Badge bg={u.role === 'superadmin' ? 'danger' : 'info'}>
                                            {u.roleRelation ? u.roleRelation.name : (u.role === 'superadmin' ? 'Superadmin' : 'No Role')}
                                        </Badge>
                                    </td>
                                    <td><Badge bg={u.isActive !== false ? 'success' : 'secondary'}>{u.isActive !== false ? 'Active' : 'Inactive'}</Badge></td>
                                    <td className="text-center">
                                        <div className="btn-group">
                                            {canEdit && (
                                                <>
                                                    <Button size="sm" variant="outline-primary" onClick={() => { 
                                                        setSelectedUser(u); 
                                                        setForms({ 
                                                            ...forms, 
                                                            edit: { 
                                                                username: u.username, 
                                                                email: u.email, 
                                                                phone: u.phone, 
                                                                role: u.role || 'editor', 
                                                                roleId: u.roleId ? String(u.roleId) : '', 
                                                                isActive: u.isActive !== false,
                                                                customizePermissions: false,
                                                                permissions: mergePermissions(u.permissions || u.roleRelation?.permissions)
                                                            } 
                                                        }); 
                                                        setModals({ ...modals, edit: true }); 
                                                    }}>Edit</Button>
                                                    
                                                    <Button size="sm" variant="outline-info" onClick={() => { setSelectedUser(u); setForms({ ...forms, reset: '' }); setModals({ ...modals, reset: true }); }}>Key</Button>
                                                </>
                                            )}
                                            
                                            {canDelete && (
                                                <Button size="sm" variant="outline-danger" disabled={u.role === 'superadmin'} onClick={() => { 
                                                    setSelectedUser(u); 
                                                    setModals({ ...modals, delete: true }); 
                                                }}>Del</Button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {users.length === 0 && <tr><td colSpan="6" className="text-center py-4 text-muted">No users found</td></tr>}
                        </tbody>
                    </Table>
                </Card.Body>
            </Card>

            {/* Create User Modal */}
            <Modal show={modals.create} onHide={() => setModals({ ...modals, create: false })} size={superAdmin && forms.create.customizePermissions ? 'lg' : undefined} centered>
                <Modal.Header closeButton><Modal.Title>Create User</Modal.Title></Modal.Header>
                <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                    <Form.Group className="mb-2"><Form.Label>Username</Form.Label><Form.Control value={forms.create.username} onChange={e => setForms({ ...forms, create: { ...forms.create, username: e.target.value } })} /></Form.Group>
                    <Form.Group className="mb-2"><Form.Label>Email</Form.Label><Form.Control value={forms.create.email} onChange={e => setForms({ ...forms, create: { ...forms.create, email: e.target.value } })} /></Form.Group>
                    <Form.Group className="mb-2"><Form.Label>Phone</Form.Label><Form.Control value={forms.create.phone} onChange={e => setForms({ ...forms, create: { ...forms.create, phone: e.target.value } })} /></Form.Group>
                    <Form.Group className="mb-2"><Form.Label>Password</Form.Label><Form.Control type="password" value={forms.create.password} onChange={e => setForms({ ...forms, create: { ...forms.create, password: e.target.value } })} /></Form.Group>
                    
                    {superAdmin && (
                        <Form.Check
                            type="switch"
                            id="create-superadmin-switch"
                            label="Make Superadmin (Full System Access)"
                            className="fw-semibold text-danger mt-2 mb-2"
                            checked={forms.create.role === 'superadmin'}
                            onChange={e => {
                                const isSuper = e.target.checked;
                                setForms({
                                    ...forms,
                                    create: {
                                        ...forms.create,
                                        role: isSuper ? 'superadmin' : 'editor',
                                        roleId: isSuper ? '' : forms.create.roleId,
                                        customizePermissions: isSuper ? false : forms.create.customizePermissions
                                    }
                                });
                            }}
                        />
                    )}

                    {superAdmin && forms.create.role !== 'superadmin' && roles.length > 0 && (
                        <Form.Group className="mb-2">
                            <Form.Label>Assign Role</Form.Label>
                            <Form.Select value={forms.create.roleId} onChange={e => handleRoleSelectChange('create', e.target.value)}>
                                <option value="">No Role Assigned</option>
                                {roles.map(r => (
                                    <option key={r.id} value={r.id}>{r.name}</option>
                                ))}
                            </Form.Select>
                        </Form.Group>
                    )}

                    {superAdmin && forms.create.role !== 'superadmin' && renderPermissionsEditor('create')}
                </Modal.Body>
                <Modal.Footer><Button variant="secondary" onClick={() => setModals({ ...modals, create: false })}>Cancel</Button><Button onClick={() => handleAction('create', forms.create)} disabled={saving}>Create</Button></Modal.Footer>
            </Modal>

            {/* Edit User Modal */}
            <Modal show={modals.edit} onHide={() => setModals({ ...modals, edit: false })} size={superAdmin && forms.edit.customizePermissions ? 'lg' : undefined} centered>
                <Modal.Header closeButton><Modal.Title>Edit User</Modal.Title></Modal.Header>
                <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                    <Form.Group className="mb-2"><Form.Label>Username</Form.Label><Form.Control value={forms.edit.username} onChange={e => setForms({ ...forms, edit: { ...forms.edit, username: e.target.value } })} /></Form.Group>
                    
                    {superAdmin && (
                        <Form.Check
                            type="switch"
                            id="edit-superadmin-switch"
                            label="Make Superadmin (Full System Access)"
                            className="fw-semibold text-danger mt-2 mb-2"
                            checked={forms.edit.role === 'superadmin'}
                            disabled={activeUser?.id && selectedUser?.id === activeUser.id}
                            onChange={e => {
                                const isSuper = e.target.checked;
                                setForms({
                                    ...forms,
                                    edit: {
                                        ...forms.edit,
                                        role: isSuper ? 'superadmin' : 'editor',
                                        roleId: isSuper ? '' : forms.edit.roleId,
                                        customizePermissions: isSuper ? false : forms.edit.customizePermissions
                                    }
                                });
                            }}
                        />
                    )}

                    {superAdmin && forms.edit.role !== 'superadmin' && roles.length > 0 && (
                        <Form.Group className="mb-2">
                            <Form.Label>Assign Role</Form.Label>
                            <Form.Select value={forms.edit.roleId} onChange={e => handleRoleSelectChange('edit', e.target.value)}>
                                <option value="">No Role Assigned</option>
                                {roles.map(r => (
                                    <option key={r.id} value={r.id}>{r.name}</option>
                                ))}
                            </Form.Select>
                        </Form.Group>
                    )}
                    <Form.Check type="switch" label="Active" checked={forms.edit.isActive} onChange={e => setForms({ ...forms, edit: { ...forms.edit, isActive: e.target.checked } })} />

                    {superAdmin && forms.edit.role !== 'superadmin' && renderPermissionsEditor('edit')}
                </Modal.Body>
                <Modal.Footer><Button variant="secondary" onClick={() => setModals({ ...modals, edit: false })}>Cancel</Button><Button onClick={() => handleAction('edit', forms.edit)} disabled={saving}>Save</Button></Modal.Footer>
            </Modal>

            {/* Reset Password Modal */}
            <Modal show={modals.reset} onHide={() => setModals({ ...modals, reset: false })} centered>
                <Modal.Header closeButton><Modal.Title>Reset Password</Modal.Title></Modal.Header>
                <Modal.Body><Form.Control type="password" placeholder="New Password" value={forms.reset} onChange={e => setForms({ ...forms, reset: e.target.value })} /></Modal.Body>
                <Modal.Footer><Button onClick={() => handleAction('reset', forms.reset)} disabled={saving}>Reset</Button></Modal.Footer>
            </Modal>

            {/* Delete Modal */}
            <Modal show={modals.delete} onHide={() => setModals({ ...modals, delete: false })} centered>
                <Modal.Header closeButton><Modal.Title>Confirm Delete</Modal.Title></Modal.Header>
                <Modal.Body>Are you sure you want to delete <strong>{selectedUser?.username}</strong>?</Modal.Body>
                <Modal.Footer><Button variant="secondary" onClick={() => setModals({ ...modals, delete: false })}>Cancel</Button><Button variant="danger" onClick={() => handleAction('delete')} disabled={saving}>Delete</Button></Modal.Footer>
            </Modal>
        </div>
    );
};

export default UsersListClient;

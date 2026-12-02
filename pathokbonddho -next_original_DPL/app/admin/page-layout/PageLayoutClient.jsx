'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Row, Col, Card, Button, Form, Modal, Spinner, Badge, Tab, Nav } from 'react-bootstrap';
import api from "@/app/lib/api";
import { toast } from 'sonner';
import { PreviewCellContent } from './components/ExcelGrid';
import useSWR, { mutate } from 'swr';
import { fetcher } from "@/app/lib/swr-config";
import { createNewSection, fetchAutoNewsMap } from './utils/gridHelpers';

const PageLayoutClient = ({ initialPages, isAdmin }) => {
    const router = useRouter();
    const { data: swrPages, isLoading: loading } = useSWR(isAdmin ? '/layout' : null, fetcher, {
        fallbackData: initialPages,
        revalidateOnFocus: false
    });

    const pages = Array.isArray(swrPages) ? swrPages : (swrPages?.data || []);
    const [selectedPage, setSelectedPage] = useState(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [previewAutoNewsData, setPreviewAutoNewsData] = useState({});
    const [newPage, setNewPage] = useState({ name: '', autoNewsSelection: false, sections: [createNewSection(3, 3)] });

    const refreshData = () => mutate('/layout');

    const handleSelectPage = async (id) => {
        try {
            const res = await api.get(`/layout/${id}`);
            const pageData = res.data?.data || res.data;
            setSelectedPage(pageData);
            const autoMap = await fetchAutoNewsMap(pageData, api).catch(() => ({}));
            setPreviewAutoNewsData(autoMap);
        } catch (err) {
            toast.error("Failed to load page preview");
        }
    };

    const handleCreatePage = async () => {
        if (!newPage.name?.trim()) {
            toast.warning("Please enter a page name");
            return;
        }
        try {
            const res = await api.post('/layout', newPage);
            setShowCreateModal(false);
            setNewPage({ name: '', autoNewsSelection: false, sections: [createNewSection(3, 3)] });
            refreshData();
            const createdId = res.data?.id || res.data?.data?.id;
            if (createdId) {
                router.push(`/admin/page-layout/edit/${createdId}`);
            } else {
                toast.success("Page created");
            }
        } catch (err) {
            toast.error(err.response?.data?.message || "Failed to create page");
        }
    };

    if (!isAdmin) return <div className="p-4 text-center"><h4>Access Denied</h4></div>;
    if (loading && !pages.length) return <div className="p-5 text-center"><Spinner animation="border" /></div>;

    return (
        <div className="container-fluid mt-4">
            <Row>
                <Col md={3}>
                    <Card className="shadow-sm">
                        <Card.Header className="d-flex justify-content-between align-items-center">
                            <span>Pages</span>
                            <Button size="sm" onClick={() => setShowCreateModal(true)}>+</Button>
                        </Card.Header>
                        <Card.Body className="p-0">
                            <div className="list-group list-group-flush">
                                {pages.map(p => (
                                    <div
                                        key={p.id}
                                        className={`list-group-item list-group-item-action d-flex justify-content-between align-items-center ${selectedPage?.id === p.id ? 'active' : ''}`}
                                        style={{ cursor: 'pointer' }}
                                        onClick={() => handleSelectPage(p.id)}
                                    >
                                        <span className="text-truncate" style={{ maxWidth: '120px' }}>{p.name}</span>
                                        <div className="btn-group">
                                            <Button
                                                size="sm"
                                                variant={selectedPage?.id === p.id ? "light" : "outline-primary"}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    router.push(`/admin/page-layout/edit/${p.id}`);
                                                }}
                                            >
                                                Edit
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant={selectedPage?.id === p.id ? "light" : "outline-danger"}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (confirm('Delete?')) {
                                                        api.delete(`/layout/${p.id}`).then(() => {
                                                            if (selectedPage?.id === p.id) setSelectedPage(null);
                                                            refreshData();
                                                        });
                                                    }
                                                }}
                                            >
                                                ×
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={9}>
                    {selectedPage ? (
                        <Card className="shadow-sm">
                            <Card.Header className="d-flex justify-content-between align-items-center">
                                <h4 className="mb-0">Layout: {selectedPage.name}</h4>
                                <Button
                                    size="sm"
                                    variant="primary"
                                    onClick={() => router.push(`/admin/page-layout/edit/${selectedPage.id}`)}
                                >
                                    Edit Layout
                                </Button>
                            </Card.Header>
                            <Card.Body>
                                <Tab.Container defaultActiveKey="preview">
                                    <Nav variant="tabs" className="mb-3">
                                        <Nav.Item>
                                            <Nav.Link eventKey="preview">Grid Preview</Nav.Link>
                                        </Nav.Item>
                                        <Nav.Item>
                                            <Nav.Link eventKey="json">JSON Data</Nav.Link>
                                        </Nav.Item>
                                    </Nav>
                                    <Tab.Content>
                                        <Tab.Pane eventKey="preview">
                                            {selectedPage.PageSections?.map((section, sectionIndex) => (
                                                <div key={sectionIndex} className="mb-4">
                                                    <h5>{section.name || `Section ${sectionIndex + 1}`}</h5>
                                                    <div className="table-responsive">
                                                        <table className="table table-bordered">
                                                            <tbody>
                                                                {(section.Rows || section.rows)?.map((row, rowIndex) => (
                                                                    <tr key={rowIndex}>
                                                                        {(row.Columns || row.columns)?.map((column, colIndex) => {
                                                                            if (column.merged && !column.masterCell) return null;
                                                                            return (
                                                                                <td
                                                                                    key={colIndex}
                                                                                    className="p-2"
                                                                                    rowSpan={column.rowSpan || 1}
                                                                                    colSpan={column.colSpan || 1}
                                                                                    style={{
                                                                                        minWidth: '150px',
                                                                                        verticalAlign: 'top',
                                                                                        backgroundColor: column.contentId ? '#fff' : '#f8f9fa'
                                                                                    }}
                                                                                >
                                                                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                                                                        <Badge bg={
                                                                                            column.contentType === 'news' ? 'primary' :
                                                                                                column.contentType === 'most_read' ? 'danger' :
                                                                                                    column.contentType === 'image' ? 'success' :
                                                                                                        column.contentType === 'video' ? 'danger' :
                                                                                                            column.contentType === 'ad' ? 'warning' : 'secondary'
                                                                                        } className="text-uppercase" style={{ fontSize: '0.65rem' }}>
                                                                                            {column.contentType === 'news' && '📰 '}
                                                                                            {column.contentType === 'most_read' && '🔥 '}
                                                                                            {column.contentType === 'image' && '🖼️ '}
                                                                                            {column.contentType === 'video' && '🎥 '}
                                                                                            {column.contentType === 'ad' && '📢 '}
                                                                                            {column.contentType === 'most_read' ? 'Most Read (সর্বাধিক পঠিত)' : (column.contentType || 'text')}
                                                                                        </Badge>
                                                                                        <div>
                                                                                            {column.tag && <Badge bg="info" className="me-1" style={{ fontSize: '0.6rem' }}>{column.tag}</Badge>}
                                                                                            {column.design && <Badge bg="warning" text="dark" style={{ fontSize: '0.6rem' }}>{column.design}</Badge>}
                                                                                        </div>
                                                                                    </div>

                                                                                    {column.contentId && column.contentType && column.contentType !== 'text' && (
                                                                                        <PreviewCellContent
                                                                                            contentType={column.contentType}
                                                                                            contentId={column.contentId}
                                                                                            contentTitle={column.contentTitle}
                                                                                        />
                                                                                    )}

                                                                                    {(!column.contentId && column.contentType === 'news' && column.tag && (selectedPage.autoNewsSelection || section.autoNewsSelection)) && (
                                                                                        <PreviewCellContent
                                                                                            contentType="news"
                                                                                            autoNewsItem={previewAutoNewsData[`${sectionIndex}-${rowIndex}-${colIndex}`] || { newsHeadline: "Auto News Placeholder..." }}
                                                                                        />
                                                                                    )}

                                                                                    {(!column.contentId && column.contentType && column.contentType !== 'text' && !(column.contentType === 'news' && column.tag && (selectedPage.autoNewsSelection || section.autoNewsSelection))) && (
                                                                                        <div className="text-center text-muted small py-2" style={{ fontSize: '0.75rem' }}>
                                                                                            <em>{column.contentType === 'most_read' ? 'Auto Top 6 (24h)' : 'No content selected'}</em>
                                                                                        </div>
                                                                                    )}

                                                                                    <div className="mt-1">
                                                                                        <small className="text-muted" style={{ fontSize: '0.6rem' }}>
                                                                                            Size: {column.width}/12
                                                                                        </small>
                                                                                    </div>
                                                                                </td>
                                                                            );
                                                                        })}
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </div>
                                            ))}
                                        </Tab.Pane>
                                        <Tab.Pane eventKey="json">
                                            <pre className="bg-dark text-light p-3 rounded" style={{ maxHeight: '500px', overflow: 'auto' }}>
                                                {JSON.stringify(selectedPage, null, 2)}
                                            </pre>
                                        </Tab.Pane>
                                    </Tab.Content>
                                </Tab.Container>
                            </Card.Body>
                        </Card>
                    ) : (
                        <div className="text-center p-5 border rounded bg-light text-muted">
                            <i className="fas fa-layer-group fa-3x mb-3"></i>
                            <p>Select a page to preview its layout, or click Edit to open the full-page editor</p>
                        </div>
                    )}
                </Col>
            </Row>

            <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} centered>
                <Modal.Header closeButton><Modal.Title>Create New Page</Modal.Title></Modal.Header>
                <Modal.Body>
                    <Form.Group className="mb-3">
                        <Form.Label>Name</Form.Label>
                        <Form.Control value={newPage.name} onChange={e => setNewPage({ ...newPage, name: e.target.value })} />
                    </Form.Group>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowCreateModal(false)}>Cancel</Button>
                    <Button variant="primary" onClick={handleCreatePage}>Create</Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default PageLayoutClient;

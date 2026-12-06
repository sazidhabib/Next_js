'use client';

import React, { useState, useEffect } from 'react';
import { Table, Form, Button, Card, Spinner, Pagination, Row, Col, InputGroup, Dropdown } from 'react-bootstrap';
import { toast } from 'sonner';
import Link from 'next/link';
import api from "@/app/lib/api";
import { useAuth } from "@/app/providers/AuthProvider";
import useSWR from 'swr';
import { fetcher } from "@/app/lib/swr-config";

const formatRelativeTime = (dateValue) => {
    if (!dateValue) return '—';
    const date = new Date(dateValue);
    if (isNaN(date.getTime())) return '—';

    const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diffSeconds < 60) return 'Just now';
    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60) return `${diffMinutes} min ago`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 30) return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
    return date.toLocaleDateString();
};

const NewsListClient = ({ initialNews, initialTotalPages, initialTotalCount = 0, isAdmin }) => {
    const { user } = useAuth();
    const { data: meData } = useSWR(isAdmin ? '/auth/me' : null, fetcher, { revalidateOnFocus: false });
    const activeUser = meData?.user || user;
    const canEdit = activeUser?.role === 'superadmin' || !!activeUser?.permissions?.news?.edit;
    const canDelete = activeUser?.role === 'superadmin' || !!activeUser?.permissions?.news?.delete;

    const [news, setNews] = useState(initialNews || []);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(50);
    const [totalPages, setTotalPages] = useState(initialTotalPages || 1);
    const [totalCount, setTotalCount] = useState(initialTotalCount || (initialNews?.length || 0));
    const [search, setSearch] = useState('');
    const [type, setType] = useState('');
    const [status, setStatus] = useState('all');
    const [sortBy, setSortBy] = useState('updatedAt');
    const [sortOrder, setSortOrder] = useState('DESC');
    const [bulkAction, setBulkAction] = useState('');
    const [selected, setSelected] = useState([]);

    const fetchNews = async () => {
        setLoading(true);
        try {
            const params = {
                page,
                limit,
                search,
                status,
                sortBy,
                sortOrder,
                ...(type && { newsType: type })
            };
            const res = await api.get('/news', { params });
            const data = res.data;
            const items = data.news || data.rows || data.data || (Array.isArray(data) ? data : []);
            setNews(items);

            const resolvedTotal = typeof data.totalCount === 'number'
                ? data.totalCount
                : (typeof data.total === 'number' ? data.total : items.length);
            setTotalCount(resolvedTotal);

            let pages = data.totalPages || Math.ceil(resolvedTotal / limit) || 1;
            if (pages > 1000 && typeof data.totalCount === 'number') {
                pages = Math.ceil(data.totalCount / limit);
            }
            setTotalPages(Math.max(1, pages));
        } catch (err) {
            toast.error("Failed to fetch news");
            setNews([]);
        } finally {
            setLoading(false);
        }
    };

    const isFirstRun = React.useRef(true);
    useEffect(() => {
        if (isFirstRun.current) {
            isFirstRun.current = false;
            return;
        }
        if (isAdmin) fetchNews();
    }, [page, limit, search, status, type, sortBy, sortOrder, isAdmin]);

    const handleSort = (column) => {
        if (sortBy === column) {
            setSortOrder(prev => (prev === 'DESC' ? 'ASC' : 'DESC'));
        } else {
            setSortBy(column);
            setSortOrder(column === 'updatedAt' ? 'DESC' : 'ASC');
        }
        setPage(1);
    };

    const renderSortIcon = (column) => {
        if (sortBy !== column) {
            return <i className="fas fa-sort ms-1 text-muted opacity-50" style={{ fontSize: '0.7rem' }}></i>;
        }
        return sortOrder === 'ASC'
            ? <i className="fas fa-arrow-up ms-1 text-success" style={{ fontSize: '0.7rem' }}></i>
            : <i className="fas fa-arrow-down ms-1 text-success" style={{ fontSize: '0.7rem' }}></i>;
    };

    const handleBulk = async () => {
        if (!bulkAction || selected.length === 0) return;
        if (bulkAction === 'delete') {
            if (!canDelete) {
                toast.error("You do not have permission to delete news.");
                return;
            }
            if (!confirm(`Delete ${selected.length} items?`)) return;
        }

        try {
            if (bulkAction === 'delete') {
                await api.post('/news/bulk-delete', { newsIds: selected });
                toast.success("Bulk delete successful");
            }
            setSelected([]);
            setBulkAction('');
            fetchNews();
        } catch (err) {
            toast.error("Bulk action failed");
        }
    };

    const handleDelete = async (id) => {
        if (!canDelete) {
            toast.error("You do not have permission to delete news.");
            return;
        }
        if (!confirm("Delete this news post?")) return;
        try {
            await api.delete(`/news/${id}`);
            toast.success("Deleted");
            fetchNews();
        } catch (err) {
            toast.error("Delete failed");
        }
    };

    const getEditPath = (n) => {
        if (n.newsType === 'photo') return `/admin/photo-news/edit/${n.id}`;
        if (n.newsType === 'video') return `/admin/video-news/edit/${n.id}`;
        return `/admin/news/edit/${n.id}`;
    };

    const renderTypePill = (newsType) => {
        const typeConfig = {
            standard: { label: 'News story', dotColor: '#64748b' },
            video: { label: 'Video story', dotColor: '#ef4444' },
            photo: { label: 'Photo story', dotColor: '#3b82f6' }
        };
        const cfg = typeConfig[newsType] || typeConfig.standard;
        return (
            <span
                className="d-inline-flex align-items-center gap-2 px-2 py-1 rounded-pill border bg-light text-secondary"
                style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}
            >
                <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: cfg.dotColor, display: 'inline-block' }}></span>
                {cfg.label}
            </span>
        );
    };

    const renderStatusIndicator = (n) => {
        const statusMap = {
            published: { label: 'LIVE', color: '#10b981' },
            draft: { label: 'DRAFT', color: '#f59e0b' },
            scheduled: { label: 'SCHEDULED', color: '#0ea5e9' }
        };
        const cfg = statusMap[n.status] || { label: (n.status || 'UNKNOWN').toUpperCase(), color: '#6b7280' };
        const tooltip = n.status === 'scheduled' && n.newsSchedule
            ? `Scheduled for: ${new Date(n.newsSchedule).toLocaleString()}`
            : undefined;

        return (
            <span
                className="d-inline-flex align-items-center gap-2 fw-semibold"
                style={{ fontSize: '0.75rem', color: cfg.color, whiteSpace: 'nowrap' }}
                title={tooltip}
            >
                <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: cfg.color, display: 'inline-block' }}></span>
                {cfg.label}
            </span>
        );
    };

    if (!isAdmin) return <div className="p-4 text-center"><h4>Access Denied</h4></div>;

    const startItem = totalCount === 0 ? 0 : (page - 1) * limit + 1;
    const endItem = Math.min(page * limit, totalCount);

    return (
        <div className="container-fluid mt-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div className="d-flex align-items-center gap-2 text-muted" style={{ fontSize: '0.875rem' }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#10b981', display: 'inline-block' }}></span>
                    <span>
                        Showing <strong className="text-dark">{startItem}–{endItem}</strong> of <strong className="text-dark">{totalCount.toLocaleString()}</strong>
                    </span>
                </div>

                <div className="d-flex align-items-center gap-3">
                    <div className="d-flex align-items-center gap-2">
                        <span className="text-muted small">Per page</span>
                        <Form.Select
                            size="sm"
                            style={{ width: '80px' }}
                            value={limit}
                            onChange={e => { setLimit(Number(e.target.value)); setPage(1); }}
                        >
                            <option value={20}>20</option>
                            <option value={50}>50</option>
                            <option value={100}>100</option>
                        </Form.Select>
                    </div>
                    {canEdit && <Link href="/admin/news/create" className="btn btn-primary btn-sm">+ Create News</Link>}
                </div>
            </div>

            <Row className="mb-3 g-2">
                <Col md={4}>
                    <Form.Control
                        placeholder="Search news..."
                        value={search}
                        onChange={e => { setSearch(e.target.value); setPage(1); }}
                    />
                </Col>
                <Col md={2}>
                    <Form.Select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
                        <option value="all">All Status</option>
                        <option value="published">Published (LIVE)</option>
                        <option value="draft">Draft</option>
                        <option value="scheduled">Scheduled</option>
                    </Form.Select>
                </Col>
                <Col md={2}>
                    <Form.Select value={type} onChange={e => { setType(e.target.value); setPage(1); }}>
                        <option value="">All Types</option>
                        <option value="standard">News story</option>
                        <option value="photo">Photo story</option>
                        <option value="video">Video story</option>
                    </Form.Select>
                </Col>
                <Col md={4}>
                    <InputGroup>
                        <Form.Select value={bulkAction} onChange={e => setBulkAction(e.target.value)}>
                            <option value="">Bulk Actions</option>
                            {canDelete && <option value="delete">Delete Selected</option>}
                        </Form.Select>
                        <Button variant="outline-primary" onClick={handleBulk} disabled={!bulkAction || selected.length === 0}>Apply</Button>
                    </InputGroup>
                </Col>
            </Row>

            <Card className="shadow-sm border-0">
                <Card.Body className="p-0">
                    <Table responsive hover className="mb-0 align-middle">
                        <thead className="bg-light border-bottom" style={{ fontSize: '0.75rem', letterSpacing: '0.04em' }}>
                            <tr className="text-muted text-uppercase">
                                <th style={{ width: '40px' }} className="ps-3">
                                    <Form.Check
                                        checked={selected.length === news.length && news.length > 0}
                                        onChange={e => setSelected(e.target.checked ? news.map(n => n.id) : [])}
                                    />
                                </th>
                                <th
                                    style={{ cursor: 'pointer', minWidth: '280px' }}
                                    onClick={() => handleSort('newsHeadline')}
                                >
                                    <span>TITLE</span>
                                    {renderSortIcon('newsHeadline')}
                                    <span className="ms-2 fw-normal text-lowercase text-muted" style={{ fontSize: '0.72rem' }}>
                                        {startItem}–{endItem} of {totalCount.toLocaleString()}
                                    </span>
                                </th>
                                <th style={{ width: '95px' }}>VIEW</th>
                                <th
                                    style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}
                                    className={sortBy === 'updatedAt' ? 'text-success' : ''}
                                    onClick={() => handleSort('updatedAt')}
                                >
                                    UPDATED{renderSortIcon('updatedAt')}
                                </th>
                                <th style={{ whiteSpace: 'nowrap' }}>CREATED BY</th>
                                <th style={{ whiteSpace: 'nowrap' }}>UPDATED BY</th>
                                <th
                                    style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}
                                    onClick={() => handleSort('newsType')}
                                >
                                    TYPE{renderSortIcon('newsType')}
                                </th>
                                <th
                                    style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}
                                    className="pe-3"
                                    onClick={() => handleSort('status')}
                                >
                                    STATUS{renderSortIcon('status')}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan="8" className="text-center py-5"><Spinner animation="border" /></td></tr>
                            ) : (
                                news.map(n => {
                                    const createdByDisplay = n.creator?.username || n.createdByName || '—';
                                    const updatedByDisplay = n.updater?.username || n.updatedByName || '—';
                                    const viewHref = `/news/${n.slug || n.id}`;

                                    return (
                                        <tr key={n.id}>
                                            <td className="ps-3">
                                                <Form.Check
                                                    checked={selected.includes(n.id)}
                                                    onChange={e => setSelected(e.target.checked ? [...selected, n.id] : selected.filter(id => id !== n.id))}
                                                />
                                            </td>
                                            <td>
                                                <div className="d-flex justify-content-between align-items-center gap-2">
                                                    <div>
                                                        {canEdit ? (
                                                            <Link href={getEditPath(n)} className="text-decoration-none text-dark fw-semibold font-bangla hover-danger">
                                                                {n.newsHeadline}
                                                            </Link>
                                                        ) : (
                                                            <span className="fw-semibold text-dark font-bangla">{n.newsHeadline}</span>
                                                        )}
                                                    </div>

                                                    {(canEdit || canDelete) && (
                                                        <Dropdown align="end">
                                                            <Dropdown.Toggle
                                                                variant="link"
                                                                size="sm"
                                                                className="text-muted text-decoration-none p-1 border-0 shadow-none"
                                                                bsPrefix="p-0"
                                                                aria-label="Article actions"
                                                            >
                                                                <i className="fas fa-ellipsis-h"></i>
                                                            </Dropdown.Toggle>
                                                            <Dropdown.Menu>
                                                                {canEdit && (
                                                                    <Dropdown.Item as={Link} href={getEditPath(n)}>
                                                                        <i className="fas fa-edit me-2 text-primary"></i>Edit
                                                                    </Dropdown.Item>
                                                                )}
                                                                <Dropdown.Item as={Link} href={viewHref} target="_blank">
                                                                    <i className="fas fa-external-link-alt me-2 text-info"></i>View Live
                                                                </Dropdown.Item>
                                                                {canDelete && (
                                                                    <>
                                                                        <Dropdown.Divider />
                                                                        <Dropdown.Item className="text-danger" onClick={() => handleDelete(n.id)}>
                                                                            <i className="fas fa-trash me-2"></i>Delete
                                                                        </Dropdown.Item>
                                                                    </>
                                                                )}
                                                            </Dropdown.Menu>
                                                        </Dropdown>
                                                    )}
                                                </div>
                                            </td>
                                            <td>
                                                <Link
                                                    href={viewHref}
                                                    target="_blank"
                                                    className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                                                    style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}
                                                >
                                                    <i className="fas fa-external-link-alt" style={{ fontSize: '0.7rem' }}></i>
                                                    <span>View</span>
                                                </Link>
                                            </td>
                                            <td
                                                className="text-teal-700 small"
                                                style={{ whiteSpace: 'nowrap' }}
                                                title={n.updatedAt ? new Date(n.updatedAt).toLocaleString() : undefined}
                                            >
                                                <span style={{ borderBottom: '1px dotted currentColor' }}>
                                                    {formatRelativeTime(n.updatedAt || n.createdAt)}
                                                </span>
                                            </td>
                                            <td className="small text-secondary" style={{ whiteSpace: 'nowrap' }}>{createdByDisplay}</td>
                                            <td className="small text-secondary" style={{ whiteSpace: 'nowrap' }}>{updatedByDisplay}</td>
                                            <td>{renderTypePill(n.newsType)}</td>
                                            <td className="pe-3">{renderStatusIndicator(n)}</td>
                                        </tr>
                                    );
                                })
                            )}
                            {!loading && news.length === 0 && (
                                <tr><td colSpan="8" className="text-center py-4 text-muted">No news found</td></tr>
                            )}
                        </tbody>
                    </Table>
                </Card.Body>
            </Card>

            {totalPages > 1 && (
                <div className="d-flex justify-content-center align-items-center gap-2 mt-3">
                    <Pagination className="mb-0">
                        <Pagination.Prev disabled={page === 1} onClick={() => setPage(page - 1)} />
                    </Pagination>

                    <div style={{ minWidth: '150px', textAlign: 'center' }}>
                        <small className="text-muted">
                            Page <strong>{page}</strong> of <strong>{totalPages}</strong>
                        </small>
                    </div>

                    <InputGroup style={{ maxWidth: '120px' }}>
                        <Form.Control
                            placeholder="Go to..."
                            type="number"
                            min="1"
                            max={totalPages}
                            defaultValue={page}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    const newPage = Math.max(1, Math.min(totalPages, parseInt(e.target.value) || 1));
                                    setPage(newPage);
                                    e.target.value = '';
                                }
                            }}
                            className="text-center"
                            size="sm"
                        />
                    </InputGroup>

                    <Pagination className="mb-0">
                        <Pagination.Next disabled={page === totalPages} onClick={() => setPage(page + 1)} />
                    </Pagination>
                </div>
            )}
        </div>
    );
};

export default NewsListClient;

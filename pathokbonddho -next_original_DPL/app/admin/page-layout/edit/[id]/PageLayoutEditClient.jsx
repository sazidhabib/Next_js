'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Container, Row, Col, Card, Button, Form, Spinner, Alert } from 'react-bootstrap';
import { toast } from 'sonner';
import api from '@/app/lib/api';
import { mutate } from 'swr';
import { ExcelGridSection } from '../../components/ExcelGrid';
import {
    createNewSection,
    normalizeSectionGrid,
    normalizeLayoutForEdit,
    fetchAutoNewsMap,
    buildSavePayload
} from '../../utils/gridHelpers';

const PageLayoutEditClient = ({ pageId, initialLayout, initialTags, initialMenus, initialDesigns, isAdmin }) => {
    const router = useRouter();
    const [editPage, setEditPage] = useState(() => normalizeLayoutForEdit(initialLayout));
    const [loading, setLoading] = useState(!initialLayout);
    const [saving, setSaving] = useState(false);
    const [availableTags] = useState(initialTags || []);
    const [availableDesigns] = useState(initialDesigns || []);
    const [menus] = useState(initialMenus || []);
    const [autoNewsData, setAutoNewsData] = useState({});

    useEffect(() => {
        if (!isAdmin) return;
        if (!initialLayout && pageId) {
            setLoading(true);
            api.get(`/layout/${pageId}`)
                .then(res => {
                    const normalized = normalizeLayoutForEdit(res.data?.data || res.data);
                    setEditPage(normalized);
                })
                .catch(() => toast.error("Failed to load page layout"))
                .finally(() => setLoading(false));
        }
    }, [isAdmin, pageId, initialLayout]);

    useEffect(() => {
        if (editPage && (editPage.autoNewsSelection || editPage.PageSections?.some(s => s.autoNewsSelection))) {
            fetchAutoNewsMap(editPage, api).then(setAutoNewsData).catch(() => {});
        } else {
            setAutoNewsData({});
        }
    }, [editPage]);

    const handleSave = async () => {
        if (!editPage?.name?.trim()) {
            toast.warning("Page Name is required");
            return;
        }
        setSaving(true);
        try {
            const cleanPayload = buildSavePayload(editPage, autoNewsData);
            await api.patch(`/layout/${editPage.id || pageId}`, cleanPayload);
            toast.success("Layout saved successfully");
            mutate('/layout');
        } catch (err) {
            console.error("Save error:", err);
            toast.error("Save failed: " + (err.response?.data?.error || err.message));
        } finally {
            setSaving(false);
        }
    };

    const updateGridCell = (sIdx, rIdx, cIdx, field, value) => {
        setEditPage(prev => {
            const newData = JSON.parse(JSON.stringify(prev));
            newData.PageSections[sIdx].rows[rIdx].columns[cIdx][field] = value;
            return newData;
        });
    };

    const updateCellContent = (sIdx, rIdx, cIdx, type, id, title) => {
        setEditPage(prev => {
            const newData = JSON.parse(JSON.stringify(prev));
            const cell = newData.PageSections[sIdx].rows[rIdx].columns[cIdx];
            cell.contentType = type;
            cell.contentId = id;
            cell.contentTitle = title;
            return newData;
        });
    };

    const clearGridCell = (sIdx, rIdx, cIdx) => {
        setEditPage(prev => {
            const newData = JSON.parse(JSON.stringify(prev));
            const cell = newData.PageSections?.[sIdx]?.rows?.[rIdx]?.columns?.[cIdx];
            if (!cell) return prev;
            cell.contentType = 'text';
            cell.contentId = null;
            cell.contentTitle = null;
            cell.tag = '';
            cell.design = '';
            return newData;
        });
        toast.info(`Cell ${String.fromCharCode(65 + cIdx)}${rIdx + 1} cleared`);
    };

    const addRowToSection = (si) => {
        setEditPage(prev => {
            const newData = JSON.parse(JSON.stringify(prev));
            const section = normalizeSectionGrid(newData.PageSections[si]);
            const cols = Math.max(1, ...(section.rows || []).map(r => (r.columns || []).length), 3);
            const width = Math.max(1, Math.floor(12 / cols));
            section.rows.push({
                rowOrder: section.rows.length + 1,
                columns: Array.from({ length: cols }, (_, i) => ({
                    colOrder: i + 1,
                    contentType: 'news',
                    width,
                    merged: false,
                    masterCell: false,
                    rowSpan: 1,
                    colSpan: 1
                }))
            });
            normalizeSectionGrid(section);
            return newData;
        });
    };

    const addColumnToSection = (si) => {
        setEditPage(prev => {
            const newData = JSON.parse(JSON.stringify(prev));
            const section = normalizeSectionGrid(newData.PageSections[si]);
            const newCount = (section.rows[0]?.columns?.length || 0) + 1;
            const width = Math.max(1, Math.floor(12 / newCount));
            section.rows.forEach(r => {
                r.columns.push({
                    colOrder: r.columns.length + 1,
                    contentType: 'news',
                    width,
                    merged: false,
                    masterCell: false,
                    rowSpan: 1,
                    colSpan: 1
                });
            });
            normalizeSectionGrid(section);
            return newData;
        });
    };

    const deleteRowFromSection = (si, ri) => {
        const section = editPage?.PageSections?.[si];
        if (!section?.rows || section.rows.length <= 1) {
            toast.warning("Cannot delete the last remaining row.");
            return;
        }
        const targetRow = section.rows[ri];
        const hasContentOrMerge = (targetRow?.columns || []).some(
            c => (c.contentType && c.contentType !== 'text') || c.contentId || c.tag || c.design || c.merged
        );
        if (hasContentOrMerge && !window.confirm(`Row ${ri + 1} contains content or merged cells. Delete Row ${ri + 1}?`)) {
            return;
        }

        setEditPage(prev => {
            const newData = JSON.parse(JSON.stringify(prev));
            const sec = normalizeSectionGrid(newData.PageSections[si]);
            const rows = sec.rows;

            for (let r = 0; r < rows.length; r++) {
                for (let c = 0; c < rows[r].columns.length; c++) {
                    const cell = rows[r].columns[c];
                    if (!cell.masterCell) continue;
                    const rs = cell.rowSpan || 1;
                    const cs = cell.colSpan || 1;

                    if (r < ri && r + rs - 1 >= ri) {
                        cell.rowSpan = Math.max(1, rs - 1);
                    } else if (r === ri && rs > 1 && rows[ri + 1]) {
                        const below = rows[ri + 1].columns[c];
                        if (below) {
                            below.contentType = cell.contentType;
                            below.contentId = cell.contentId;
                            below.contentTitle = cell.contentTitle;
                            below.tag = cell.tag;
                            below.design = cell.design;
                            if (rs - 1 > 1 || cs > 1) {
                                below.masterCell = true;
                                below.merged = true;
                                below.rowSpan = Math.max(1, rs - 1);
                                below.colSpan = cs;
                            }
                        }
                    }
                }
            }

            rows.splice(ri, 1);
            normalizeSectionGrid(sec);
            return newData;
        });
    };

    const deleteColumnFromSection = (si, ci) => {
        const section = editPage?.PageSections?.[si];
        const colCount = section?.rows?.[0]?.columns?.length || 0;
        if (!section || colCount <= 1) {
            toast.warning("Cannot delete the last remaining column.");
            return;
        }
        const colLetter = String.fromCharCode(65 + ci);
        const hasContentOrMerge = section.rows.some(r => {
            const c = r.columns?.[ci];
            return c && ((c.contentType && c.contentType !== 'text') || c.contentId || c.tag || c.design || c.merged);
        });
        if (hasContentOrMerge && !window.confirm(`Column ${colLetter} contains content or merged cells. Delete Column ${colLetter}?`)) {
            return;
        }

        setEditPage(prev => {
            const newData = JSON.parse(JSON.stringify(prev));
            const sec = normalizeSectionGrid(newData.PageSections[si]);
            const rows = sec.rows;

            for (let r = 0; r < rows.length; r++) {
                for (let c = 0; c < rows[r].columns.length; c++) {
                    const cell = rows[r].columns[c];
                    if (!cell.masterCell) continue;
                    const rs = cell.rowSpan || 1;
                    const cs = cell.colSpan || 1;

                    if (c < ci && c + cs - 1 >= ci) {
                        cell.colSpan = Math.max(1, cs - 1);
                    } else if (c === ci && cs > 1 && rows[r].columns[ci + 1]) {
                        const right = rows[r].columns[ci + 1];
                        right.contentType = cell.contentType;
                        right.contentId = cell.contentId;
                        right.contentTitle = cell.contentTitle;
                        right.tag = cell.tag;
                        right.design = cell.design;
                        if (rs > 1 || cs - 1 > 1) {
                            right.masterCell = true;
                            right.merged = true;
                            right.rowSpan = rs;
                            right.colSpan = Math.max(1, cs - 1);
                        }
                    }
                }
                rows[r].columns.splice(ci, 1);
            }

            normalizeSectionGrid(sec);
            return newData;
        });
    };

    const mergeGridCells = (sIdx, mergeData) => {
        setEditPage(prev => {
            const newData = JSON.parse(JSON.stringify(prev));
            const section = newData.PageSections[sIdx];
            if (mergeData.action === 'merge') {
                const { startRow, startCol, endRow, endCol, cells } = mergeData;
                const master = section.rows[startRow].columns[startCol];
                master.merged = true;
                master.masterCell = true;
                master.rowSpan = endRow - startRow + 1;
                master.colSpan = endCol - startCol + 1;
                master.mergedCells = cells.slice(1);
                cells.slice(1).forEach(c => {
                    const cell = section.rows?.[c.row]?.columns?.[c.col];
                    if (cell) {
                        cell.merged = true;
                        cell.masterCell = false;
                        cell.masterCellKey = `${startRow}-${startCol}`;
                    }
                });
            } else if (mergeData.action === 'split') {
                const { row: rIdx, col: cIdx } = mergeData;
                const master = section.rows?.[rIdx]?.columns?.[cIdx];
                if (master?.merged && master.masterCell) {
                    const cellsToRestore = Array.isArray(master.mergedCells)
                        ? master.mergedCells
                        : (master.mergedCells && typeof master.mergedCells === 'object' ? Object.values(master.mergedCells) : []);
                    cellsToRestore.forEach(c => {
                        const cell = section.rows?.[c.row]?.columns?.[c.col];
                        if (cell) {
                            cell.merged = false;
                            delete cell.masterCellKey;
                        }
                    });
                    master.merged = false;
                    master.masterCell = false;
                    master.rowSpan = 1;
                    master.colSpan = 1;
                    delete master.mergedCells;
                }
            }
            normalizeSectionGrid(section);
            return newData;
        });
    };

    const moveSection = (sectionIndex, direction) => {
        const targetIndex = sectionIndex + direction;
        setEditPage(prev => {
            const sections = prev?.PageSections || [];
            if (targetIndex < 0 || targetIndex >= sections.length) return prev;
            const newData = JSON.parse(JSON.stringify(prev));
            const temp = newData.PageSections[sectionIndex];
            newData.PageSections[sectionIndex] = newData.PageSections[targetIndex];
            newData.PageSections[targetIndex] = temp;
            return newData;
        });
    };

    if (!isAdmin) return <div className="p-4 text-center"><h4>Access Denied</h4></div>;
    if (loading) return <div className="p-5 text-center"><Spinner animation="border" /></div>;
    if (!editPage) {
        return (
            <Container className="py-5">
                <Alert variant="warning">
                    Page layout not found. <Link href="/admin/page-layout">Back to Page Layouts</Link>
                </Alert>
            </Container>
        );
    }

    return (
        <div className="container-fluid pb-5 px-2 px-md-3" style={{ minWidth: 0, maxWidth: '100%' }}>
            {/* Sticky Top Editor Header (positioned below 56px Admin navbar) */}
            <div className="sticky-top bg-white border-bottom shadow-sm py-2 py-md-3 px-2 px-md-3 mb-4" style={{ top: '56px', zIndex: 1010 }}>
                <Row className="align-items-center g-2">
                    <Col xs={12} lg={4} className="d-flex align-items-center gap-2 min-w-0">
                        <Button variant="outline-secondary" size="sm" className="flex-shrink-0" onClick={() => router.push('/admin/page-layout')}>
                            ← Back
                        </Button>
                        <h5 className="mb-0 text-truncate fs-6 fs-md-5">Edit Layout: {editPage.name}</h5>
                    </Col>
                    <Col xs={12} sm={6} lg={4}>
                        <Form.Control
                            size="sm"
                            value={editPage.name || ''}
                            onChange={e => setEditPage({ ...editPage, name: e.target.value })}
                            placeholder="Page Name"
                        />
                    </Col>
                    <Col xs={12} sm={6} lg={4} className="d-flex flex-wrap align-items-center justify-content-sm-end gap-2 gap-md-3">
                        <Form.Check
                            type="switch"
                            id="auto-news-page-switch"
                            label="Global Auto News"
                            className="mb-0 small"
                            checked={editPage.autoNewsSelection || false}
                            onChange={e => {
                                const checked = e.target.checked;
                                const newEditPage = JSON.parse(JSON.stringify(editPage));
                                newEditPage.autoNewsSelection = checked;
                                if (!checked) {
                                    newEditPage.PageSections?.forEach(sec => {
                                        sec.rows?.forEach(row => {
                                            row.columns?.forEach(col => {
                                                if (col.tag && col.contentType === 'news') {
                                                    col.contentId = null;
                                                    col.contentTitle = null;
                                                }
                                            });
                                        });
                                    });
                                }
                                setEditPage(newEditPage);
                            }}
                        />
                        <Button variant="success" size="sm" onClick={handleSave} disabled={saving}>
                            {saving ? 'Saving...' : 'Save Layout'}
                        </Button>
                    </Col>
                </Row>
            </div>

            <div className="px-0 px-md-2" style={{ minWidth: 0 }}>
                {editPage.PageSections?.map((s, si) => (
                    <ExcelGridSection
                        key={s.id || si}
                        section={s}
                        sectionIndex={si}
                        totalSections={editPage.PageSections.length}
                        onMoveSection={moveSection}
                        onUpdateSection={(idx, f, v) => {
                            const ss = JSON.parse(JSON.stringify(editPage.PageSections));
                            if (typeof f === 'object') {
                                Object.keys(f).forEach(k => { ss[idx][k] = f[k]; });
                                if (f.name === 'সর্বাধিক পঠিত') {
                                    ss[idx].rows?.forEach(row => {
                                        row.columns?.forEach(col => {
                                            if (!col.contentType || col.contentType === 'text') {
                                                col.contentType = 'news';
                                            }
                                        });
                                    });
                                }
                            } else {
                                ss[idx][f] = v;
                            }
                            if (f === 'autoNewsSelection' && v === false) {
                                ss[idx].rows?.forEach(row => {
                                    row.columns?.forEach(col => {
                                        if (col.tag && col.contentType === 'news') {
                                            col.contentId = null;
                                            col.contentTitle = null;
                                        }
                                    });
                                });
                            }
                            setEditPage({ ...editPage, PageSections: ss });
                        }}
                        onAddRow={addRowToSection}
                        onAddColumn={addColumnToSection}
                        onDeleteRow={deleteRowFromSection}
                        onDeleteColumn={deleteColumnFromSection}
                        onDeleteSection={(si) => {
                            if (window.confirm('Are you sure you want to delete this ENTIRE section? This cannot be undone.')) {
                                const ss = [...editPage.PageSections];
                                ss.splice(si, 1);
                                setEditPage({ ...editPage, PageSections: ss });
                                toast.info("Section removed (Save Layout to commit changes)");
                            }
                        }}
                        onUpdateCell={updateGridCell}
                        onUpdateCellContent={updateCellContent}
                        onClearCell={clearGridCell}
                        onMergeCells={mergeGridCells}
                        availableTags={availableTags}
                        availableDesigns={availableDesigns}
                        menus={menus}
                        globalAutoNewsSelection={editPage.autoNewsSelection}
                        autoNewsData={autoNewsData}
                    />
                ))}

                <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mt-3">
                    <Button
                        variant="primary"
                        onClick={() => setEditPage({ ...editPage, PageSections: [...(editPage.PageSections || []), createNewSection()] })}
                    >
                        + Add New Section
                    </Button>
                    <Button variant="success" onClick={handleSave} disabled={saving}>
                        {saving ? 'Saving...' : 'Save Layout'}
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default PageLayoutEditClient;

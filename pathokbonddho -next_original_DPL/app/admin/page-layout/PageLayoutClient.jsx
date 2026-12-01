'use client';

import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Form, Modal, Table, Spinner, Badge, Tab, Nav, Alert } from 'react-bootstrap';
import api from "@/app/lib/api";
import { toast } from 'react-toastify';
import { ExcelGridSection, PreviewCellContent } from './components/ExcelGrid';
import useSWR, { mutate } from 'swr';
import { fetcher } from "@/app/lib/swr-config";

const createNewSection = (rows = 3, columns = 3) => {
    const sectionRows = [];
    for (let i = 0; i < rows; i++) {
        const row = { rowOrder: i + 1, columns: [] };
        for (let j = 0; j < columns; j++) {
            row.columns.push({
                colOrder: j + 1,
                contentType: 'text',
                tag: '',
                width: Math.floor(12 / columns),
                merged: false,
                rowSpan: 1,
                colSpan: 1
            });
        }
        sectionRows.push(row);
    }
    return { layoutType: 'grid', name: `Section ${Date.now()}`, autoNewsSelection: false, rows: sectionRows };
};

const PageLayoutClient = ({ initialPages, initialTags, initialMenus, initialDesigns, isAdmin }) => {
    const { data: swrPages, error, isLoading: loading } = useSWR(isAdmin ? '/layout' : null, fetcher, {
        fallbackData: initialPages,
        revalidateOnFocus: false
    });
    
    const pages = Array.isArray(swrPages) ? swrPages : (swrPages?.data || []);
    const [selectedPage, setSelectedPage] = useState(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editPage, setEditPage] = useState(null);
    const [availableTags] = useState(initialTags || []);
    const [availableDesigns] = useState(initialDesigns || []);
    const [menus] = useState(initialMenus || []);
    const [autoNewsData, setAutoNewsData] = useState({});
    const [previewAutoNewsData, setPreviewAutoNewsData] = useState({});
    const [newPage, setNewPage] = useState({ name: '', autoNewsSelection: false, sections: [createNewSection(3, 3)] });

    const refreshData = () => mutate('/layout');

    const handleFetchForEdit = async (id) => {
        try {
            const res = await api.get(`/layout/${id}`);
            const data = res.data;
            if (data.PageSections) {
                data.PageSections = data.PageSections.map(s => normalizeSectionGrid({
                    ...s,
                    rows: (s.Rows || s.rows || []).map(r => ({
                        ...r,
                        columns: (r.Columns || r.columns || []).map(c => ({
                            ...c,
                            contentType: c.contentType || c.ContentType || 'text',
                            contentId: c.contentId || c.ContentId || null,
                            contentTitle: c.contentTitle || c.ContentTitle || null,
                            merged: !!(c.merged || c.Merged),
                            masterCell: !!(c.masterCell || c.MasterCell),
                            rowSpan: c.rowSpan || c.RowSpan || 1,
                            colSpan: c.colSpan || c.ColSpan || 1,
                            masterCellKey: c.masterCellKey || c.MasterCellKey || null,
                            mergedCells: (() => {
                                const mc = c.mergedCells || c.MergedCells;
                                if (!mc) return null;
                                if (Array.isArray(mc)) return mc;
                                if (typeof mc === 'string') {
                                    try {
                                        const p = JSON.parse(mc);
                                        return Array.isArray(p) ? p : (p ? Object.values(p) : null);
                                    } catch (e) { return null; }
                                }
                                if (typeof mc === 'object') return Object.values(mc);
                                return null;
                            })()
                        }))
                    }))
                }));
            }
            setEditPage(data);
            if (data.autoNewsSelection || (data.PageSections && data.PageSections.some(s => s.autoNewsSelection))) {
                fetchAutoNewsForPage(data);
            }
            setShowEditModal(true);
        } catch (err) { toast.error("Failed to load page"); }
    };

    const fetchAutoNewsForPage = async (pageData) => {
        if (!pageData?.PageSections) return;
        const tagCounts = {};
        const cellMap = [];
        pageData.PageSections.forEach((section, sIdx) => {
            (section.rows || section.Rows || []).forEach((row, rIdx) => {
                (row.columns || row.Columns || []).forEach((col, cIdx) => {
                    // Skip cells that are merged into another cell (not the master cell)
                    if (col.merged && !col.masterCell) return;

                    if (col.tag) {
                        tagCounts[col.tag] = (tagCounts[col.tag] || 0) + 1;
                        cellMap.push({ sIdx, rIdx, cIdx, tag: col.tag });
                    }
                });
            });
        });

        const fetchedNewsByTag = {};
        try {
            await Promise.all(Object.keys(tagCounts).map(async (tag) => {
                const count = tagCounts[tag];
                // Try by tag name first
                let res = await api.get(`/news?tag=${tag}&limit=${count}`);
                let news = res.data.news || res.data.rows || res.data.data || [];

                // If no results by tag, fallback to category/menu name
                if (news.length === 0) {
                    res = await api.get(`/news?categories=${encodeURIComponent(tag)}&limit=${count}`);
                    news = res.data.news || res.data.rows || res.data.data || [];
                }

                fetchedNewsByTag[tag] = news;
            }));

            const newAutoNewsData = {};
            const tagUsageCounter = {};

            cellMap.forEach(({ sIdx, rIdx, cIdx, tag }) => {
                const availableNews = fetchedNewsByTag[tag] || [];
                const usageCount = tagUsageCounter[tag] || 0;
                const newsItem = availableNews[usageCount] || null;
                if (newsItem) {
                    newAutoNewsData[`${sIdx}-${rIdx}-${cIdx}`] = newsItem;
                    tagUsageCounter[tag] = usageCount + 1;
                }
            });
            setAutoNewsData(newAutoNewsData);
        } catch (err) {
            console.error(err);
            toast.error("Failed to fetch auto news");
        }
    };

    const fetchPreviewAutoNews = async (pageData) => {
        if (!pageData?.PageSections) {
            setPreviewAutoNewsData({});
            return;
        }

        const isGlobalAutoActive = pageData.autoNewsSelection;
        const tagCounts = {};
        const cellMap = [];

        pageData.PageSections.forEach((section, sIdx) => {
            const isSectionAutoActive = isGlobalAutoActive || section.autoNewsSelection;
            if (!isSectionAutoActive) return;

            const secName = (section.name || '').trim();
            const isMostReadSection = secName === 'সর্বাধিক পঠিত' || secName.toLowerCase() === 'most_read';

            (section.rows || section.Rows || []).forEach((row, rIdx) => {
                (row.columns || row.Columns || []).forEach((col, cIdx) => {
                    if (col.merged && !col.masterCell) return;
                    if (col.contentType === 'news' && (isMostReadSection || col.tag)) {
                        const effectiveTag = (isMostReadSection || col.tag === 'most_read' || col.tag === 'সর্বাধিক পঠিত')
                            ? '_most_read_'
                            : col.tag;
                        tagCounts[effectiveTag] = (tagCounts[effectiveTag] || 0) + 1;
                        cellMap.push({ sIdx, rIdx, cIdx, tag: effectiveTag });
                    }
                });
            });
        });

        if (Object.keys(tagCounts).length === 0) {
            setPreviewAutoNewsData({});
            return;
        }

        const fetchedNewsByTag = {};
        try {
            await Promise.all(Object.keys(tagCounts).map(async (tag) => {
                const count = tagCounts[tag];
                if (tag === '_most_read_') {
                    const res = await api.get(`/news?status=published&sort=views&hours=24&limit=${count}`);
                    fetchedNewsByTag[tag] = res.data.news || res.data.rows || res.data.data || [];
                    return;
                }
                let res = await api.get(`/news?tag=${tag}&limit=${count}`);
                let news = res.data.news || res.data.rows || res.data.data || [];
                if (news.length === 0) {
                    res = await api.get(`/news?categories=${encodeURIComponent(tag)}&limit=${count}`);
                    news = res.data.news || res.data.rows || res.data.data || [];
                }
                fetchedNewsByTag[tag] = news;
            }));

            const newAutoNewsData = {};
            const tagUsageCounter = {};

            cellMap.forEach(({ sIdx, rIdx, cIdx, tag }) => {
                const availableNews = fetchedNewsByTag[tag] || [];
                const usageCount = tagUsageCounter[tag] || 0;
                const newsItem = availableNews[usageCount] || null;
                if (newsItem) {
                    newAutoNewsData[`${sIdx}-${rIdx}-${cIdx}`] = newsItem;
                    tagUsageCounter[tag] = usageCount + 1;
                }
            });
            setPreviewAutoNewsData(newAutoNewsData);
        } catch (err) {
            console.error("Failed to fetch auto news for preview:", err);
            setPreviewAutoNewsData({});
        }
    };

    const handleSave = async () => {
        try {
            // Deep clone the data for save
            const saveData = JSON.parse(JSON.stringify(editPage));

            // Build a clean payload that only has the fields the backend expects
            const cleanPayload = {
                name: saveData.name,
                autoNewsSelection: saveData.autoNewsSelection || false,
                PageSections: (saveData.PageSections || []).map((section, sIdx) => {
                    const isAutoActive = saveData.autoNewsSelection || section.autoNewsSelection;

                    return {
                        name: section.name || null,
                        menuSlug: section.menuSlug || null,
                        layoutType: section.layoutType || 'grid',
                        autoNewsSelection: section.autoNewsSelection || false,
                        rows: (section.rows || []).map((row, rIdx) => ({
                            rowOrder: row.rowOrder || rIdx + 1,
                            columns: (row.columns || []).map((col, cIdx) => {
                                // Check if auto news should fill this cell
                                const autoNewsKey = `${sIdx}-${rIdx}-${cIdx}`;
                                const autoItem = autoNewsData[autoNewsKey];
                                let contentType = col.contentType || 'text';
                                let contentId = col.contentId || null;
                                let contentTitle = col.contentTitle || null;

                                // Hide and clear slave cells to prevent zombie data
                                if (col.merged && !col.masterCell) {
                                    contentId = null;
                                    contentTitle = null;
                                } else if (isAutoActive && autoItem && col.tag && contentType === 'news') {
                                    // Make sure we DON'T bake the contentId for dynamic auto-news into the database!
                                    // This allows the frontend (app/page.js) to accurately pull the latest item at runtime based on the tag distribution.
                                    contentId = null;
                                    contentTitle = null;
                                }

                                // Ensure contentId is always a string if present
                                if (contentId !== null && contentId !== undefined) {
                                    contentId = String(contentId);
                                }

                                return {
                                    colOrder: col.colOrder || cIdx + 1,
                                    width: col.width || Math.floor(12 / (row.columns?.length || 3)),
                                    contentType,
                                    tag: col.tag || '',
                                    design: col.design || null,
                                    contentId,
                                    contentTitle,
                                    merged: col.merged || false,
                                    masterCell: col.masterCell || false,
                                    rowSpan: col.rowSpan || 1,
                                    colSpan: col.colSpan || 1,
                                    masterCellKey: col.masterCellKey || null,
                                    mergedCells: col.mergedCells || null,
                                };
                            })
                        }))
                    };
                })
            };

            await api.patch(`/layout/${saveData.id}`, cleanPayload);
            toast.success("Saved successfully");
            setShowEditModal(false);
            refreshData();
            // Also refresh the selected page preview so grid preview updates
            try {
                const res = await api.get(`/layout/${saveData.id}`);
                setSelectedPage(res.data);
                fetchPreviewAutoNews(res.data);
            } catch (e) {
                // If refresh fails, just clear selectedPage
                setSelectedPage(null);
                setPreviewAutoNewsData({});
            }
        } catch (err) {
            console.error("Save error:", err);
            toast.error("Save failed: " + (err.response?.data?.error || err.message));
        }
    };

    // Normalize a section's grid: pad uneven rows, clamp rowSpan/colSpan within bounds, and rebuild merge flags
    const normalizeSectionGrid = (section) => {
        const rows = section.rows || [];
        if (rows.length === 0) return section;

        const maxCols = Math.max(1, ...rows.map(r => (r.columns || []).length));
        const defaultWidth = Math.max(1, Math.floor(12 / maxCols));

        rows.forEach((row, rIdx) => {
            row.rowOrder = rIdx + 1;
            if (!row.columns) row.columns = [];
            while (row.columns.length < maxCols) {
                row.columns.push({
                    colOrder: row.columns.length + 1,
                    contentType: 'text',
                    width: defaultWidth,
                    merged: false,
                    masterCell: false,
                    rowSpan: 1,
                    colSpan: 1
                });
            }
            row.columns.forEach((col, cIdx) => {
                col.colOrder = cIdx + 1;
            });
        });

        // Capture active master spans before resetting slave flags
        const masters = [];
        rows.forEach((row, rIdx) => {
            row.columns.forEach((col, cIdx) => {
                const rs = col.rowSpan || 1;
                const cs = col.colSpan || 1;
                if (col.masterCell && (rs > 1 || cs > 1)) {
                    masters.push({
                        rIdx,
                        cIdx,
                        rowSpan: Math.min(rs, rows.length - rIdx),
                        colSpan: Math.min(cs, maxCols - cIdx)
                    });
                }
                col.merged = false;
                col.masterCell = false;
                col.rowSpan = 1;
                col.colSpan = 1;
                delete col.masterCellKey;
                delete col.mergedCells;
            });
        });

        const occupied = new Set();
        masters.forEach(({ rIdx, cIdx, rowSpan, colSpan }) => {
            if (occupied.has(`${rIdx}-${cIdx}`)) return;
            if (rowSpan <= 1 && colSpan <= 1) return;

            const master = rows[rIdx].columns[cIdx];
            const slaves = [];
            for (let r = rIdx; r < rIdx + rowSpan; r++) {
                for (let c = cIdx; c < cIdx + colSpan; c++) {
                    if (r === rIdx && c === cIdx) continue;
                    const key = `${r}-${c}`;
                    if (!occupied.has(key)) {
                        occupied.add(key);
                        const slave = rows[r].columns[c];
                        slave.merged = true;
                        slave.masterCell = false;
                        slave.masterCellKey = `${rIdx}-${cIdx}`;
                        slaves.push({ row: r, col: c });
                    }
                }
            }
            if (slaves.length > 0) {
                occupied.add(`${rIdx}-${cIdx}`);
                master.merged = true;
                master.masterCell = true;
                master.rowSpan = rowSpan;
                master.colSpan = colSpan;
                master.mergedCells = slaves;
            }
        });

        return section;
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
        const cellLabel = `${String.fromCharCode(65 + cIdx)}${rIdx + 1}`;
        toast.info(`Cell ${cellLabel} cleared`);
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
                    contentType: 'text',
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
                    contentType: 'text',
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
        if (!section || !section.rows) return;
        if (section.rows.length <= 1) {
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

            // Adjust vertical merges before removing row ri
            for (let r = 0; r < rows.length; r++) {
                for (let c = 0; c < rows[r].columns.length; c++) {
                    const cell = rows[r].columns[c];
                    if (!cell.masterCell) continue;
                    const rs = cell.rowSpan || 1;
                    const cs = cell.colSpan || 1;

                    if (r < ri && r + rs - 1 >= ri) {
                        // Master above spans across deleted row -> shrink rowSpan
                        cell.rowSpan = Math.max(1, rs - 1);
                    } else if (r === ri && rs > 1 && rows[ri + 1]) {
                        // Master is in the deleted row -> promote cell below to keep content & remaining span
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

            // Adjust horizontal merges before removing column ci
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

    const mergeGridCells = (sIdx, mergeData) => {
        const newData = JSON.parse(JSON.stringify(editPage));
        const section = newData.PageSections[sIdx];
        if (mergeData.action === 'merge') {
            const { startRow, startCol, endRow, endCol, cells } = mergeData;
            const master = section.rows[startRow].columns[startCol];
            master.merged = true; master.masterCell = true;
            master.rowSpan = endRow - startRow + 1;
            master.colSpan = endCol - startCol + 1;
            master.mergedCells = cells.slice(1);
            cells.slice(1).forEach(c => {
                const row = section.rows && section.rows[c.row];
                const cell = row && row.columns ? row.columns[c.col] : null;
                if (cell) {
                    cell.merged = true; 
                    cell.masterCell = false; 
                    cell.masterCellKey = `${startRow}-${startCol}`;
                }
            });
        } else if (mergeData.action === 'split') {
            const { row: rIdx, col: cIdx } = mergeData;
            const masterRow = section.rows && section.rows[rIdx];
            const master = masterRow && masterRow.columns ? masterRow.columns[cIdx] : null;
            
            if (master && master.merged && master.masterCell) {
                const cellsToRestore = Array.isArray(master.mergedCells) 
                    ? master.mergedCells 
                    : (master.mergedCells && typeof master.mergedCells === 'object' ? Object.values(master.mergedCells) : []);
                
                cellsToRestore.forEach(c => {
                    const row = section.rows && section.rows[c.row];
                    const cell = row && row.columns ? row.columns[c.col] : null;
                    if (cell) {
                        cell.merged = false; 
                        delete cell.masterCellKey;
                    }
                });
                master.merged = false; master.masterCell = false; master.rowSpan = 1; master.colSpan = 1; delete master.mergedCells;
            }
        }


        setEditPage(newData);
    };

    if (!isAdmin) return <div className="p-4 text-center"><h4>Access Denied</h4></div>;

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
                                    <div key={p.id} className={`list-group-item list-group-item-action d-flex justify-content-between align-items-center ${selectedPage?.id === p.id ? 'active' : ''}`} style={{cursor: 'pointer'}} onClick={() => api.get(`/layout/${p.id}`).then(r => { setSelectedPage(r.data); fetchPreviewAutoNews(r.data); })}>
                                        <span className="text-truncate" style={{maxWidth: '120px'}}>{p.name}</span>
                                        <div className="btn-group">
                                            <Button size="sm" variant={selectedPage?.id === p.id ? "light" : "outline-primary"} onClick={(e) => { e.stopPropagation(); handleFetchForEdit(p.id); }}>Edit</Button>
                                            <Button size="sm" variant={selectedPage?.id === p.id ? "light" : "outline-danger"} onClick={(e) => { e.stopPropagation(); if (confirm('Delete?')) api.delete(`/layout/${p.id}`).then(() => refreshData()); }}>×</Button>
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
                            <Card.Header>
                                <h4 className="mb-0">Layout: {selectedPage.name}</h4>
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
                                                                                    {/* Header: Content Type + Badges */}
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

                                                                                    {/* Content Preview */}
                                                                                    {column.contentId && column.contentType && column.contentType !== 'text' && (
                                                                                        <PreviewCellContent
                                                                                            contentType={column.contentType}
                                                                                            contentId={column.contentId}
                                                                                            contentTitle={column.contentTitle}
                                                                                        />
                                                                                    )}

                                                                                    {/* Auto News Preview (if auto active and no static contentId) */}
                                                                                    {(!column.contentId && column.contentType === 'news' && column.tag && (selectedPage.autoNewsSelection || section.autoNewsSelection)) && (
                                                                                        <PreviewCellContent
                                                                                            contentType="news"
                                                                                            autoNewsItem={previewAutoNewsData[`${sectionIndex}-${rowIndex}-${colIndex}`] || { newsHeadline: "Auto News Placeholder..." }}
                                                                                        />
                                                                                    )}

                                                                                    {/* Fallback: No content selected */}
                                                                                    {(!column.contentId && column.contentType && column.contentType !== 'text' && !(column.contentType === 'news' && column.tag && (selectedPage.autoNewsSelection || section.autoNewsSelection))) && (
                                                                                        <div className="text-center text-muted small py-2" style={{ fontSize: '0.75rem' }}>
                                                                                            <em>No content selected</em>
                                                                                        </div>
                                                                                    )}

                                                                                    {/* Size info */}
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
                            <p>Select a page to preview its layout</p>
                        </div>
                    )}
                </Col>
            </Row>

            <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="xl" fullscreen="lg-down">
                <Modal.Header closeButton><Modal.Title>Edit Layout: {editPage?.name}</Modal.Title></Modal.Header>
                <Modal.Body className="bg-light">
                    <Row className="mb-4">
                        <Col md={8}>
                            <Form.Group><Form.Label>Page Name</Form.Label><Form.Control value={editPage?.name || ''} onChange={e => setEditPage({...editPage, name: e.target.value})}/></Form.Group>
                        </Col>
                        <Col md={4} className="d-flex align-items-end">
                            <Form.Check type="switch" id="auto-news-page-switch" label="Global Auto News Selection" checked={editPage?.autoNewsSelection || false} onChange={e => {
                                const checked = e.target.checked;
                                const newEditPage = JSON.parse(JSON.stringify(editPage));
                                newEditPage.autoNewsSelection = checked;
                                // When disabling global auto news, clear auto-filled content from all sections
                                if (!checked) {
                                    (newEditPage.PageSections || []).forEach(section => {
                                        (section.rows || []).forEach(row => {
                                            (row.columns || []).forEach(col => {
                                                if (col.tag && col.contentType === 'news') {
                                                    col.contentId = null;
                                                    col.contentTitle = null;
                                                }
                                            });
                                        });
                                    });
                                    setAutoNewsData({});
                                }
                                setEditPage(newEditPage);
                                if (checked) fetchAutoNewsForPage(newEditPage);
                            }} />
                        </Col>
                    </Row>
                    {editPage?.PageSections?.map((s, si) => (
                        <ExcelGridSection
                            key={s.id || si}
                            section={s}
                            sectionIndex={si}
                            onUpdateSection={(idx, f, v) => {
                                const ss = JSON.parse(JSON.stringify(editPage.PageSections));
                                if (typeof f === 'object') {
                                    Object.keys(f).forEach(k => { ss[idx][k] = f[k]; });
                                } else {
                                    ss[idx][f] = v;
                                }
                                // Clear section cells if autoNews is turned OFF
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
                                const newEditPage = { ...editPage, PageSections: ss };
                                setEditPage(newEditPage);
                                // Trigger fetch if enabling auto news for a section
                                if (f === 'autoNewsSelection' && v === true) {
                                    fetchAutoNewsForPage(newEditPage);
                                }
                            }}
                            onAddRow={addRowToSection}
                            onAddColumn={addColumnToSection}
                            onDeleteRow={deleteRowFromSection}
                            onDeleteColumn={deleteColumnFromSection}
                            onClearCell={clearGridCell}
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
                            onMergeCells={mergeGridCells}
                            availableTags={availableTags}
                            availableDesigns={availableDesigns}
                            menus={menus}
                            globalAutoNewsSelection={editPage?.autoNewsSelection}
                            autoNewsData={autoNewsData}
                        />
                    ))}
                    <Button variant="primary" className="mt-2" onClick={() => setEditPage({...editPage, PageSections: [...(editPage.PageSections || []), createNewSection()]})}>+ Add New Section</Button>
                </Modal.Body>
                <Modal.Footer><Button variant="secondary" onClick={() => setShowEditModal(false)}>Cancel</Button><Button variant="success" onClick={handleSave}>Save Layout</Button></Modal.Footer>
            </Modal>

            <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} centered>
                <Modal.Header closeButton><Modal.Title>Create New Page</Modal.Title></Modal.Header>
                <Modal.Body>
                    <Form.Group className="mb-3"><Form.Label>Name</Form.Label><Form.Control value={newPage.name} onChange={e => setNewPage({...newPage, name: e.target.value})}/></Form.Group>
                </Modal.Body>
                <Modal.Footer><Button variant="secondary" onClick={() => setShowCreateModal(false)}>Cancel</Button><Button variant="primary" onClick={() => api.post('/layout', newPage).then(() => { setShowCreateModal(false); refreshData(); })}>Create</Button></Modal.Footer>
            </Modal>
        </div>
    );
};

export default PageLayoutClient;

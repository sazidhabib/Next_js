export const createNewSection = (rows = 3, columns = 3) => {
    const sectionRows = [];
    for (let i = 0; i < rows; i++) {
        const row = { rowOrder: i + 1, columns: [] };
        for (let j = 0; j < columns; j++) {
            row.columns.push({
                colOrder: j + 1,
                contentType: 'news',
                tag: '',
                width: Math.floor(12 / columns),
                merged: false,
                masterCell: false,
                rowSpan: 1,
                colSpan: 1
            });
        }
        sectionRows.push(row);
    }
    return { layoutType: 'grid', name: `Section ${Date.now()}`, autoNewsSelection: false, rows: sectionRows };
};

export const normalizeSectionGrid = (section) => {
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
                contentType: 'news',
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

export const normalizeLayoutForEdit = (rawData) => {
    if (!rawData) return null;
    const data = JSON.parse(JSON.stringify(rawData));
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
                            } catch { return null; }
                        }
                        if (typeof mc === 'object') return Object.values(mc);
                        return null;
                    })()
                }))
            }))
        }));
    }
    return data;
};

export const fetchAutoNewsMap = async (pageData, apiClient) => {
    if (!pageData?.PageSections) return {};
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

    if (Object.keys(tagCounts).length === 0) return {};

    const fetchedNewsByTag = {};
    await Promise.all(Object.keys(tagCounts).map(async (tag) => {
        const count = tagCounts[tag];
        if (tag === '_most_read_') {
            const res = await apiClient.get(`/news?status=published&sort=views&hours=24&limit=${count}`);
            fetchedNewsByTag[tag] = res.data.news || res.data.rows || res.data.data || [];
            return;
        }
        let res = await apiClient.get(`/news?tag=${encodeURIComponent(tag)}&limit=${count}`);
        let news = res.data.news || res.data.rows || res.data.data || [];
        if (news.length === 0) {
            res = await apiClient.get(`/news?categories=${encodeURIComponent(tag)}&limit=${count}`);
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

    return newAutoNewsData;
};

export const buildSavePayload = (editPage, autoNewsData = {}) => {
    const saveData = JSON.parse(JSON.stringify(editPage));
    return {
        name: saveData.name,
        autoNewsSelection: saveData.autoNewsSelection || false,
        PageSections: (saveData.PageSections || []).map((section, sIdx) => {
            const isAutoActive = saveData.autoNewsSelection || section.autoNewsSelection;
            const secName = (section.name || '').trim();
            const isMostReadSection = secName === 'সর্বাধিক পঠিত' || secName.toLowerCase() === 'most_read';
            return {
                name: section.name || null,
                menuSlug: section.menuSlug || null,
                layoutType: section.layoutType || 'grid',
                autoNewsSelection: section.autoNewsSelection || false,
                rows: (section.rows || []).map((row, rIdx) => ({
                    rowOrder: row.rowOrder || rIdx + 1,
                    columns: (row.columns || []).map((col, cIdx) => {
                        const autoItem = autoNewsData[`${sIdx}-${rIdx}-${cIdx}`];
                        const contentType = col.contentType || 'text';
                        let contentId = col.contentId || null;
                        let contentTitle = col.contentTitle || null;

                        if (col.merged && !col.masterCell) {
                            contentId = null;
                            contentTitle = null;
                        } else if (isAutoActive && autoItem && (col.tag || isMostReadSection) && contentType === 'news') {
                            contentId = null;
                            contentTitle = null;
                        }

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
};

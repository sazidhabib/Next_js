const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Op } = require('sequelize');
const ImageRegistry = require('../models/imageRegistry');
const News = require('../models/news-model');
const NewsGalleryItem = require('../models/news-gallery-item');
const Photo = require('../models/photo');
const Author = require('../models/author-model');
const Tag = require('../models/tag-model');
const About = require('../models/about-model');
const Ad = require('../models/ad-model');

const PROJECT_ROOT = path.resolve(__dirname, '..');

class ImageService {
    static normalizeFilePath(filePath) {
        if (!filePath) return '';
        return String(filePath).trim().replace(/\\/g, '/').replace(/^\/+/, '');
    }

    static computeFileHashFromDisk(filePath) {
        try {
            const norm = this.normalizeFilePath(filePath);
            if (!norm) return null;
            const diskPath = path.join(PROJECT_ROOT, norm);
            if (!fs.existsSync(diskPath) || !fs.statSync(diskPath).isFile()) return null;
            const buf = fs.readFileSync(diskPath);
            return crypto.createHash('sha256').update(buf).digest('hex');
        } catch {
            return null;
        }
    }

    // Register a new image (deduplicated by filePath and fileHash)
    static async registerImage(filename, filePath, sourceType, sourceId, mimeType = null, fileSize = null, fileHash = null) {
        try {
            const normalizedPath = this.normalizeFilePath(filePath || filename);
            if (!normalizedPath) return null;

            const normalizedFilename = path.basename(normalizedPath);
            if (!normalizedFilename) return null;

            const resolvedHash = fileHash || this.computeFileHashFromDisk(normalizedPath);

            // Check if already registered by filePath (either with or without leading slash)
            let existing = await ImageRegistry.findOne({
                where: {
                    filePath: { [Op.in]: [normalizedPath, `/${normalizedPath}`] }
                },
                order: [['id', 'ASC']]
            });

            if (!existing && resolvedHash) {
                existing = await ImageRegistry.findOne({
                    where: { fileHash: resolvedHash },
                    order: [['id', 'ASC']]
                });
                // Ensure existing file actually belongs to the same directory
                if (existing) {
                    const existingDir = path.dirname(this.normalizeFilePath(existing.filePath));
                    const targetDir = path.dirname(normalizedPath);
                    if (existingDir !== targetDir) {
                        existing = null;
                    }
                }
            }

            if (existing) {
                const updates = {};
                if (!existing.fileHash && resolvedHash) updates.fileHash = resolvedHash;
                if (!existing.mimeType && mimeType) updates.mimeType = mimeType;
                if (!existing.fileSize && fileSize) updates.fileSize = fileSize;
                if (existing.filename !== normalizedFilename && existing.filename.includes('/')) {
                    updates.filename = normalizedFilename;
                }
                if (Object.keys(updates).length > 0) {
                    await existing.update(updates);
                }
                return existing;
            }

            return await ImageRegistry.create({
                filename: normalizedFilename,
                filePath: normalizedPath,
                sourceType: sourceType || 'other',
                sourceId: sourceId ?? null,
                mimeType,
                fileSize,
                fileHash: resolvedHash
            });
        } catch (error) {
            console.error('Error registering image:', error);
            throw error;
        }
    }

    /**
     * Count how many database records still reference this filePath or filename.
     */
    static async countFileReferences(filePath) {
        const norm = this.normalizeFilePath(filePath);
        if (!norm) return 0;

        const basename = path.basename(norm);
        const variants = [norm, `/${norm}`, basename];

        const [
            newsFieldCount,
            newsContentCount,
            galleryCount,
            photoCount,
            adCount,
            authorCount,
            tagCount,
            aboutCount
        ] = await Promise.all([
            News.count({
                where: {
                    [Op.or]: [
                        { leadImage: { [Op.in]: variants } },
                        { thumbImage: { [Op.in]: variants } },
                        { metaImage: { [Op.in]: variants } }
                    ]
                }
            }),
            News.count({
                where: {
                    [Op.or]: [
                        { content: { [Op.like]: `%${norm}%` } },
                        { highlight: { [Op.like]: `%${norm}%` } }
                    ]
                }
            }),
            NewsGalleryItem.count({ where: { imageUrl: { [Op.in]: variants } } }),
            Photo.count({ where: { imageUrl: { [Op.in]: variants } } }),
            Ad.count({
                where: {
                    [Op.or]: [
                        { image: { [Op.in]: variants } },
                        { mobileImage: { [Op.in]: variants } }
                    ]
                }
            }),
            Author.count({ where: { image: { [Op.in]: variants } } }),
            Tag.count({ where: { image: { [Op.in]: variants } } }),
            About.count({ where: { imageUrl: { [Op.in]: variants } } })
        ]);

        return (
            newsFieldCount +
            newsContentCount +
            galleryCount +
            photoCount +
            adCount +
            authorCount +
            tagCount +
            aboutCount
        );
    }

    /**
     * Safely delete a file from disk (and optionally ImageRegistry) only if nothing else references it.
     */
    static async safeDeleteFile(filePath, { removeRegistry = true } = {}) {
        const norm = this.normalizeFilePath(filePath);
        if (!norm) return { deleted: false, refCount: 0 };

        const refCount = await this.countFileReferences(norm);
        if (refCount > 0) {
            return { deleted: false, refCount };
        }

        const diskPath = path.join(PROJECT_ROOT, norm);
        let deleted = false;
        if (fs.existsSync(diskPath) && fs.statSync(diskPath).isFile()) {
            fs.unlinkSync(diskPath);
            deleted = true;
        }

        if (removeRegistry) {
            await ImageRegistry.destroy({
                where: {
                    filePath: { [Op.in]: [norm, `/${norm}`] }
                }
            });
        }

        return { deleted, refCount: 0 };
    }

    /**
     * Deduplicate existing files in uploads/post_image (dryRun by default).
     * Groups identical SHA-256 files, updates DB references to the oldest canonical path,
     * backfills fileHash, and removes orphaned duplicate files & registry rows when dryRun=false.
     */
    static async dedupeExistingImages({ dryRun = true, subdir = 'post_image' } = {}) {
        const relDir = subdir ? `uploads/${subdir}` : 'uploads';
        const diskDir = subdir ? path.join(PROJECT_ROOT, 'uploads', subdir) : path.join(PROJECT_ROOT, 'uploads');
        const imageExts = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

        if (!fs.existsSync(diskDir)) {
            return {
                dryRun,
                scannedFiles: 0,
                duplicateGroups: 0,
                duplicateFilesFound: 0,
                filesDeleted: 0,
                bytesSaved: 0,
                dbRowsUpdated: 0,
                registryRowsRemoved: 0,
                sampleGroups: []
            };
        }

        const entries = fs.readdirSync(diskDir, { withFileTypes: true })
            .filter(d => d.isFile() && imageExts.has(path.extname(d.name).toLowerCase()));

        const hashGroups = new Map();
        for (const entry of entries) {
            const relPath = `${relDir}/${entry.name}`;
            const fullPath = path.join(diskDir, entry.name);
            const stat = fs.statSync(fullPath);
            const buf = fs.readFileSync(fullPath);
            const hash = crypto.createHash('sha256').update(buf).digest('hex');

            if (!hashGroups.has(hash)) hashGroups.set(hash, []);
            hashGroups.get(hash).push({
                filename: entry.name,
                relPath,
                fullPath,
                size: stat.size,
                mtimeMs: stat.mtimeMs
            });
        }

        let duplicateGroups = 0;
        let duplicateFilesFound = 0;
        let filesDeleted = 0;
        let bytesSaved = 0;
        let dbRowsUpdated = 0;
        let registryRowsRemoved = 0;
        const sampleGroups = [];

        for (const [hash, group] of hashGroups.entries()) {
            // Pick earliest modified file as canonical
            group.sort((a, b) => a.mtimeMs - b.mtimeMs);
            const canonical = group[0];

            if (!dryRun) {
                // Backfill fileHash for canonical file in ImageRegistry
                const existingReg = await ImageRegistry.findOne({
                    where: { filePath: { [Op.in]: [canonical.relPath, `/${canonical.relPath}`] } }
                });
                if (existingReg) {
                    const updates = {};
                    if (!existingReg.fileHash) updates.fileHash = hash;
                    if (!existingReg.fileSize) updates.fileSize = canonical.size;
                    if (existingReg.filename !== canonical.filename) updates.filename = canonical.filename;
                    if (Object.keys(updates).length > 0) await existingReg.update(updates);
                }
            }

            if (group.length <= 1) continue;

            duplicateGroups++;
            const duplicates = group.slice(1);
            duplicateFilesFound += duplicates.length;
            const groupBytes = duplicates.reduce((acc, f) => acc + f.size, 0);
            bytesSaved += groupBytes;

            if (sampleGroups.length < 20) {
                sampleGroups.push({
                    hash: hash.slice(0, 12),
                    canonical: canonical.relPath,
                    duplicates: duplicates.map(d => d.relPath),
                    bytesSaved: groupBytes
                });
            }

            if (dryRun) continue;

            for (const dup of duplicates) {
                const dupVariants = [dup.relPath, `/${dup.relPath}`];

                // Update News fields
                const [uLead] = await News.update(
                    { leadImage: canonical.relPath },
                    { where: { leadImage: { [Op.in]: dupVariants } } }
                );
                const [uThumb] = await News.update(
                    { thumbImage: canonical.relPath },
                    { where: { thumbImage: { [Op.in]: dupVariants } } }
                );
                const [uMeta] = await News.update(
                    { metaImage: canonical.relPath },
                    { where: { metaImage: { [Op.in]: dupVariants } } }
                );
                dbRowsUpdated += uLead + uThumb + uMeta;

                // Update News content/highlight HTML references
                const newsWithHtml = await News.findAll({
                    where: {
                        [Op.or]: [
                            { content: { [Op.like]: `%${dup.relPath}%` } },
                            { highlight: { [Op.like]: `%${dup.relPath}%` } }
                        ]
                    }
                });
                for (const n of newsWithHtml) {
                    const nextContent = n.content ? n.content.split(dup.relPath).join(canonical.relPath) : n.content;
                    const nextHighlight = n.highlight ? n.highlight.split(dup.relPath).join(canonical.relPath) : n.highlight;
                    if (nextContent !== n.content || nextHighlight !== n.highlight) {
                        await n.update({ content: nextContent, highlight: nextHighlight });
                        dbRowsUpdated++;
                    }
                }

                // Update NewsGalleryItem and Photo
                const [uGallery] = await NewsGalleryItem.update(
                    { imageUrl: canonical.relPath },
                    { where: { imageUrl: { [Op.in]: dupVariants } } }
                );
                const [uPhoto] = await Photo.update(
                    { imageUrl: canonical.relPath },
                    { where: { imageUrl: { [Op.in]: dupVariants } } }
                );
                dbRowsUpdated += uGallery + uPhoto;

                // Remove duplicate ImageRegistry rows
                const removed = await ImageRegistry.destroy({
                    where: {
                        [Op.or]: [
                            { filePath: { [Op.in]: dupVariants } },
                            { filename: dup.filename, filePath: { [Op.in]: dupVariants } }
                        ]
                    }
                });
                registryRowsRemoved += removed;

                // Delete physical duplicate file
                if (fs.existsSync(dup.fullPath)) {
                    fs.unlinkSync(dup.fullPath);
                    filesDeleted++;
                }
            }
        }

        // Also clean up duplicate ImageRegistry rows pointing to the same canonical filePath
        if (!dryRun) {
            const allRegs = await ImageRegistry.findAll({ order: [['id', 'ASC']] });
            const seenPaths = new Set();
            for (const reg of allRegs) {
                const norm = this.normalizeFilePath(reg.filePath);
                if (seenPaths.has(norm)) {
                    await reg.destroy();
                    registryRowsRemoved++;
                } else {
                    seenPaths.add(norm);
                }
            }
        }

        return {
            dryRun,
            scannedFiles: entries.length,
            duplicateGroups,
            duplicateFilesFound,
            filesDeleted,
            bytesSaved,
            mbSaved: Number((bytesSaved / (1024 * 1024)).toFixed(2)),
            dbRowsUpdated,
            registryRowsRemoved,
            sampleGroups
        };
    }

    // Get all images with pagination and filtering
    static async getAllImages(page = 1, limit = 10, sourceType = null) {
        try {
            const offset = (page - 1) * limit;

            const whereClause = {};
            if (sourceType) {
                whereClause.sourceType = sourceType;
            }

            const { count, rows } = await ImageRegistry.findAndCountAll({
                where: whereClause,
                limit: limit,
                offset: offset,
                order: [['createdAt', 'DESC']],
            });

            return {
                images: rows,
                totalCount: count,
                totalPages: Math.ceil(count / limit),
                currentPage: page
            };
        } catch (error) {
            console.error('Error fetching images:', error);
            throw error;
        }
    }

    // Register existing news images
    static async registerExistingNewsImages() {
        try {
            const newsList = await News.findAll();
            let registeredCount = 0;

            for (const news of newsList) {
                if (news.leadImage && news.leadImage.trim() !== '') {
                    await this.registerImage(path.basename(news.leadImage), news.leadImage, 'news', news.id);
                    registeredCount++;
                }
                if (news.thumbImage && news.thumbImage.trim() !== '') {
                    await this.registerImage(path.basename(news.thumbImage), news.thumbImage, 'news', news.id);
                    registeredCount++;
                }
                if (news.metaImage && news.metaImage.trim() !== '') {
                    await this.registerImage(path.basename(news.metaImage), news.metaImage, 'news', news.id);
                    registeredCount++;
                }
            }

            console.log(`✅ Registered ${registeredCount} news images`);
        } catch (error) {
            console.error('Error registering news images:', error);
        }
    }

    // Scan uploads directory and register existing images
    static async scanAndRegisterExistingImages() {
        const uploadsDir = path.join(PROJECT_ROOT, 'uploads');

        try {
            if (!fs.existsSync(uploadsDir)) {
                console.log('Uploads directory does not exist');
                return;
            }

            const files = fs.readdirSync(uploadsDir);
            const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];

            let registeredCount = 0;

            for (const file of files) {
                const fileExt = path.extname(file).toLowerCase();
                if (imageExtensions.includes(fileExt)) {
                    await this.registerImage(file, `uploads/${file}`, 'other', null);
                    registeredCount++;
                }
            }

            console.log(`✅ Registered ${registeredCount} new images from uploads directory`);
            await this.registerExistingNewsImages();
        } catch (error) {
            console.error('Error scanning uploads directory:', error);
        }
    }
}

module.exports = ImageService;

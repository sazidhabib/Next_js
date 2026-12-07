"use client";
import React, { useState, useEffect } from 'react';
import api, { STATIC_URL, sanitizeImageUrl } from '@/app/lib/api';
import { Container, Button, Spinner, Badge } from 'react-bootstrap';
import Link from 'next/link';
import Image from 'next/image';
import { formatBengaliDate } from '@/app/lib/dateUtils';

const LoadMoreNews = ({ slug, tag = null, excludeIds, isLatest = false, title = "আরও খবর", noContainer = false }) => {
    const [news, setNews] = useState([]);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const API_BASE_URL = STATIC_URL;

    const stripHtml = (html) => {
        if (!html) return '';
        return html.replace(/<[^>]*>?/gm, '');
    };

    const getYoutubeId = (url) => {
        if (!url) return null;
        const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&\n?#]+)/);
        return match ? match[1] : null;
    };

    useEffect(() => {
        // Reset state when slug, tag, isLatest, or excludeIds change
        setNews([]);
        setPage(1);
        setHasMore(true);
        fetchNews(1, true, 0);
    }, [slug, tag, isLatest, JSON.stringify(excludeIds)]);

    const fetchNews = async (pageNum, isInitial = false, customOffset = null) => {
        if (!hasMore && !isInitial) return;

        try {
            setLoading(true);
            const excludeIdsParam = excludeIds && excludeIds.length > 0 ? excludeIds.join(',') : '';
            const requestLimit = isLatest ? (isInitial ? 16 : 8) : 10;
            const requestOffset = isLatest ? (customOffset !== null ? customOffset : news.length) : undefined;

            const params = {
                limit: requestLimit,
                page: pageNum,
                status: 'published',
                ...(requestOffset !== undefined ? { offset: requestOffset } : {}),
                ...(excludeIdsParam ? { excludeIds: excludeIdsParam } : {})
            };
            if (tag) {
                params.tag = tag;
            } else if (!isLatest && slug) {
                params.categories = slug;
            }

            const response = await api.get('/news', { params });

            const newNews = response.data.news || response.data.rows || [];
            const { totalPages, currentPage, totalCount } = response.data;

            if (isInitial) {
                setNews(newNews);
            } else {
                setNews(prev => {
                    const existingIds = new Set(prev.map(item => item.id || item._id));
                    const uniqueNew = newNews.filter(item => !existingIds.has(item.id || item._id));
                    return [...prev, ...uniqueNew];
                });
            }

            if (isLatest) {
                const loadedCount = (requestOffset || 0) + newNews.length;
                if (newNews.length < requestLimit || (typeof totalCount === 'number' && loadedCount >= totalCount)) {
                    setHasMore(false);
                }
            } else if (newNews.length === 0 || currentPage >= totalPages) {
                setHasMore(false);
            }
        } catch (error) {
            console.error('Error fetching remaining news:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleLoadMore = () => {
        const nextPage = page + 1;
        setPage(nextPage);
        fetchNews(nextPage, false, news.length);
    };

    const getImageUrl = (newsItem) => {
        if (!newsItem) return null;

        // In listings (frontend), we prioritize thumbImage if present.
        const imagePath = newsItem.thumbImage || newsItem.leadImage || newsItem.metaImage;

        if (!imagePath && newsItem.newsType === 'video' && newsItem.videoLink) {
            const videoId = getYoutubeId(newsItem.videoLink);
            if (videoId) return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
        }

        if (!imagePath) return null;
        return sanitizeImageUrl(imagePath);
    };

    const formatDate = (dateStr) => {
        return formatBengaliDate(dateStr);
    };

    const renderCategoryBadgeContent = (category) => {
        if (!category) return null;
        const name = category.name?.trim();
        if (name === 'ছবি') return <i className="fas fa-camera" title="ছবি"></i>;
        if (name === 'ভিডিও') return <i className="fas fa-video" title="ভিডিও"></i>;
        return name;
    };

    if (news.length === 0 && !loading && !isLatest && !tag) return null;

    const Wrapper = noContainer ? React.Fragment : Container;

    return (
        <section className={`${noContainer ? 'bg-white' : `py-4 bg-white ${isLatest || tag ? '' : 'mt-4 border-top'}`} custom-font`}>
            <Wrapper>
                <div className="section-header mb-4">
                    <div className="section-title-with-lines">
                        <h2 className="title-text font-bangla">{title}</h2>
                    </div>
                </div>

                {!loading && news.length === 0 && (
                    <div className="text-center py-5 text-muted font-bangla">
                        কোনো সংবাদ পাওয়া যায়নি।
                    </div>
                )}

                <div className={isLatest ? "row g-3" : "row g-4"}>
                    {news.map((item, index) => {
                        const imageUrl = getImageUrl(item);
                        const newsLink = `/news/${item._id || item.id}`;

                        return (
                            <div key={item.id || index} className={isLatest ? "col-12" : "col-lg-6 col-6 mb-3"}>
                                {/* Desktop Layout */}
                                <div className="d-none d-md-block news-design-title-image-side h-100 p-3 border bg-white hover-shadow transition position-relative group" style={{ transition: 'all 0.3s ease' }}>
                                    <Link href={newsLink} className="text-decoration-none text-dark stretched-link">
                                        <h5 className="fw-bold mb-3 code-font-bangla hover-danger" style={{ lineHeight: '1.5' }}>
                                            {item.alternativeHeadline || item.newsHeadline}
                                        </h5>
                                    </Link>
                                    <div className="d-flex gap-3">
                                        {getImageUrl(item) && (
                                            <div className="news-side-image-wrapper flex-shrink-0 position-relative" style={{ width: '140px', height: '95px' }}>

                                                <div className="d-block w-100 h-100 overflow-hidden">
                                                    <Image
                                                        src={getImageUrl(item)}
                                                        alt={item.newsHeadline}
                                                        fill
                                                        className="object-fit-cover news-side-image hover-zoom transition"
                                                        sizes="140px"
                                                        quality={90}
                                                    />
                                                </div>
                                                {item.Categories && item.Categories[0] && (
                                                    <Badge bg="danger" className="position-absolute top-0 start-0 m-1" style={{ zIndex: 2, fontSize: '0.65rem' }}>
                                                        {renderCategoryBadgeContent(item.Categories[0])}
                                                    </Badge>
                                                )}
                                            </div>
                                        )}
                                        <div className="flex-grow-1 d-flex flex-column justify-content-between position-relative" style={{ zIndex: 2, pointerEvents: 'none' }}>
                                            {item.shortDescription && (
                                                <p className="small custom-font text-muted mb-2 code-font-bangla" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                                    {stripHtml(item.shortDescription)}
                                                </p>
                                            )}
                                            <div className="small text-muted mt-auto" style={{ fontSize: '0.8rem' }}>
                                                <i className="bi bi-clock me-1"></i>
                                                {formatDate(item.createdAt)}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Mobile Layout */}
                                {isLatest ? (
                                    <div className="d-flex d-md-none align-items-start gap-3 pb-3 border-bottom position-relative group">
                                        {imageUrl && (
                                            <div className="position-relative flex-shrink-0 overflow-hidden" style={{ width: '130px', aspectRatio: '16/9' }}>
                                                <Image
                                                    src={imageUrl}
                                                    alt={item.newsHeadline}
                                                    fill
                                                    className="object-fit-cover"
                                                    sizes="130px"
                                                    quality={90}
                                                />
                                                {item.newsType === 'video' && (
                                                    <div className="position-absolute top-50 start-50 translate-middle d-flex align-items-center justify-content-center rounded-circle" style={{ width: '32px', height: '32px', backgroundColor: 'rgba(0,0,0,0.6)', color: '#fff' }}>
                                                        <i className="fas fa-play" style={{ fontSize: '0.75rem', marginLeft: '2px' }}></i>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                        <div className="flex-grow-1 min-w-0">
                                            <Link href={newsLink} className="text-decoration-none text-dark stretched-link">
                                                <h6 className="fw-bold mb-1 code-font-bangla hover-danger" style={{ lineHeight: '1.35', fontSize: '1rem' }}>
                                                    {item.alternativeHeadline || item.newsHeadline}
                                                </h6>
                                            </Link>
                                            <div className="small text-muted position-relative" style={{ fontSize: '0.78rem', zIndex: 2, pointerEvents: 'none' }}>
                                                {formatDate(item.createdAt)}
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="d-flex d-md-none flex-column h-100 p-2 border bg-white hover-shadow transition position-relative group" style={{ transition: 'all 0.3s ease' }}>
                                        {getImageUrl(item) && (
                                            <div className="mb-2 w-100 position-relative" style={{ aspectRatio: '16/9' }}>
                                                <div className="d-block w-100 h-100 overflow-hidden">
                                                    <Image
                                                        src={getImageUrl(item)}
                                                        alt={item.newsHeadline}
                                                        fill
                                                        className="object-fit-cover hover-zoom transition"
                                                        sizes="(max-width: 768px) 50vw, 33vw"
                                                        quality={90}
                                                    />
                                                </div>
                                                {item.Categories && item.Categories[0] && (
                                                    <Badge bg="danger" className="position-absolute top-0 start-0 m-2" style={{ zIndex: 2 }}>
                                                        {renderCategoryBadgeContent(item.Categories[0])}
                                                    </Badge>
                                                )}
                                            </div>
                                        )}
                                        <Link href={newsLink} className="text-decoration-none text-dark flex-grow-1 stretched-link">
                                            <h6 className="fw-bold mb-2 code-font-bangla hover-danger" style={{ lineHeight: '1.4', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                                {item.alternativeHeadline || item.newsHeadline}
                                            </h6>
                                        </Link>
                                        {item.shortDescription && (
                                            <p className="small text-muted mb-2 font-bangla line-clamp-2 position-relative" style={{ zIndex: 2, pointerEvents: 'none' }}>{stripHtml(item.shortDescription)}</p>
                                        )}
                                        <div className="small text-muted mt-2 position-relative" style={{ fontSize: '0.75rem', zIndex: 2, pointerEvents: 'none' }}>
                                            <i className="bi bi-clock me-1"></i>
                                            {formatDate(item.createdAt)}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {loading && (
                    <div className="text-center my-4">
                        <Spinner animation="border" variant="danger" />
                    </div>
                )}

                {hasMore && !loading && news.length > 0 && (
                    <div className="text-center mt-5 mb-3">
                        <Button
                            variant="outline-danger"
                            size="lg"
                            className="px-5 py-2 rounded-pill fw-bold font-bangla border-2"
                            onClick={handleLoadMore}
                        >
                            <i className="bi bi-arrow-clockwise me-2"></i>আরও লোড করুন
                        </Button>
                    </div>
                )}
            </Wrapper>
        </section>
    );
};

export default LoadMoreNews;

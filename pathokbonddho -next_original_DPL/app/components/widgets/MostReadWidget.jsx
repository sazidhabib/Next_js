"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Spinner } from 'react-bootstrap';
import api, { sanitizeImageUrl } from '@/app/lib/api';
import { formatBengaliDate } from '@/app/lib/dateUtils';

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const toBengaliNumber = (num) => String(num).split('').map(d => BENGALI_DIGITS[d] ?? d).join('');

const MostReadWidget = ({ cell, limit = 6 }) => {
    const initialItems = Array.isArray(cell?.resolvedContent) ? cell.resolvedContent : null;
    const [items, setItems] = useState(initialItems || []);
    const [loading, setLoading] = useState(!initialItems);

    useEffect(() => {
        if (Array.isArray(cell?.resolvedContent)) {
            setItems(cell.resolvedContent.slice(0, limit));
            setLoading(false);
            return;
        }

        let active = true;
        const fetchMostRead = async () => {
            try {
                setLoading(true);
                const res = await api.get('/news', {
                    params: {
                        status: 'published',
                        sort: 'views',
                        hours: 24,
                        limit
                    }
                });
                const list = res.data?.news || res.data?.rows || [];
                if (active) setItems(list.slice(0, limit));
            } catch (err) {
                console.error('Error fetching most read news:', err);
            } finally {
                if (active) setLoading(false);
            }
        };

        fetchMostRead();
        return () => { active = false; };
    }, [cell?.resolvedContent, limit]);

    const getImageUrl = (newsItem) => {
        if (!newsItem) return null;
        const imagePath = newsItem.thumbImage || newsItem.leadImage || newsItem.metaImage;
        if (!imagePath && newsItem.newsType === 'video' && newsItem.videoLink) {
            const match = newsItem.videoLink.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&\n?#]+)/);
            if (match?.[1]) return `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg`;
        }
        return imagePath ? sanitizeImageUrl(imagePath) : null;
    };

    if (loading) {
        return (
            <div className="p-3 border bg-white text-center">
                <Spinner animation="border" size="sm" variant="danger" />
            </div>
        );
    }

    if (!items.length) return null;

    return (
        <div className="most-read-widget bg-white border p-3 h-100 custom-font">
            <div className="d-flex align-items-center justify-content-between border-bottom pb-2 mb-3" style={{ borderColor: '#006a60' }}>
                <h5 className="mb-0 fw-bold font-bangla d-flex align-items-center gap-2" style={{ color: '#006a60' }}>
                    <span style={{ width: '4px', height: '18px', backgroundColor: '#dc3545', display: 'inline-block' }}></span>
                    সর্বাধিক পঠিত
                </h5>
            </div>

            <div className="d-flex flex-column gap-3">
                {items.map((item, idx) => {
                    const imgUrl = getImageUrl(item);
                    const href = `/news/${item._id || item.id}`;
                    return (
                        <div key={item.id || idx} className={`d-flex align-items-start gap-2 position-relative ${idx < items.length - 1 ? 'pb-3 border-bottom' : ''}`}>
                            <span
                                className="fw-bold font-bangla flex-shrink-0 d-inline-flex align-items-center justify-content-center rounded-circle"
                                style={{
                                    width: '24px',
                                    height: '24px',
                                    fontSize: '0.8rem',
                                    backgroundColor: idx === 0 ? '#dc3545' : '#f1f3f5',
                                    color: idx === 0 ? '#fff' : '#333',
                                    marginTop: '2px'
                                }}
                            >
                                {toBengaliNumber(idx + 1)}
                            </span>

                            <div className="flex-grow-1 min-w-0">
                                <Link href={href} className="text-decoration-none text-dark stretched-link">
                                    <h6
                                        className="fw-bold mb-1 font-bangla hover-danger"
                                        style={{
                                            fontSize: '0.95rem',
                                            lineHeight: '1.45',
                                            display: '-webkit-box',
                                            WebkitLineClamp: 2,
                                            WebkitBoxOrient: 'vertical',
                                            overflow: 'hidden'
                                        }}
                                    >
                                        {item.alternativeHeadline || item.newsHeadline}
                                    </h6>
                                </Link>
                                <div className="small text-muted font-bangla" style={{ fontSize: '0.75rem' }}>
                                    {formatBengaliDate(item.createdAt)}
                                </div>
                            </div>

                            {imgUrl && (
                                <div className="flex-shrink-0 position-relative overflow-hidden" style={{ width: '80px', height: '56px' }}>
                                    <Image
                                        src={imgUrl}
                                        alt={item.newsHeadline || 'News'}
                                        fill
                                        className="object-fit-cover"
                                        sizes="80px"
                                        quality={75}
                                    />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default MostReadWidget;

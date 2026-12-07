'use client';

import React, { useEffect } from 'react';
import { Form, Button, Badge } from 'react-bootstrap';

const STATUS_META = {
    draft: { label: 'Draft', badgeBg: 'warning', textColor: 'text-dark' },
    published: { label: 'Published', badgeBg: 'success', textColor: 'text-white' },
    scheduled: { label: 'Scheduled', badgeBg: 'info', textColor: 'text-white' }
};

function getScheduleCountdown(scheduleStr) {
    if (!scheduleStr) return null;
    const target = new Date(scheduleStr);
    if (isNaN(target.getTime())) return null;
    const diffMs = target.getTime() - Date.now();
    if (diffMs <= 0) {
        return { text: 'In the past (publishes immediately)', isPast: true };
    }
    const totalMinutes = Math.floor(diffMs / 60000);
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;
    const parts = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0 || parts.length === 0) parts.push(`${minutes}m`);
    return { text: `In ${parts.join(' ')}`, isPast: false };
}

export default function PublishPanel({
    status = 'draft',
    newsSchedule = '',
    onStatusChange,
    onScheduleChange,
    onSaveDraft,
    loading = false,
    isEdit = false,
    formId,
    missingFields = []
}) {
    const meta = STATUS_META[status] || STATUS_META.draft;
    const countdown = status === 'scheduled' ? getScheduleCountdown(newsSchedule) : null;

    // Ctrl+S / Cmd+S quick save as draft
    useEffect(() => {
        if (!onSaveDraft) return;
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                e.preventDefault();
                if (!loading) {
                    onSaveDraft();
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onSaveDraft, loading]);

    const getPrimaryLabel = () => {
        if (loading) {
            if (status === 'published') return isEdit ? 'Updating...' : 'Publishing...';
            if (status === 'scheduled') return 'Scheduling...';
            return 'Saving...';
        }
        if (status === 'published') return isEdit ? 'Update' : 'Publish';
        if (status === 'scheduled') return isEdit ? 'Update Schedule' : 'Schedule';
        return isEdit ? 'Update Draft' : 'Save Draft';
    };

    const getPrimaryVariant = () => {
        if (status === 'published') return 'success';
        if (status === 'scheduled') return 'info';
        return 'primary';
    };

    const scheduleMissing = status === 'scheduled' && !newsSchedule;

    const options = [
        { value: 'draft', label: 'Save as Draft' },
        { value: 'published', label: 'Publish now' },
        { value: 'scheduled', label: 'Schedule' }
    ];

    return (
        <div
            className="position-fixed bottom-0 start-50 translate-middle-x mb-3 px-3 py-2 rounded-4 shadow-lg border"
            style={{
                zIndex: 1045,
                width: 'max-content',
                maxWidth: 'calc(100vw - 24px)',
                backgroundColor: 'var(--admin-card-bg, #ffffff)',
                borderColor: 'var(--admin-card-border, #dee2e6)'
            }}
        >
            <div className="d-flex flex-wrap align-items-center justify-content-center gap-2 gap-md-3">
                {/* Status badge + optional missing fields warning */}
                <div className="d-flex align-items-center gap-2">
                    <Badge bg={meta.badgeBg} className={meta.textColor}>
                        ● {meta.label}
                    </Badge>
                    {status === 'published' && missingFields.length > 0 && (
                        <span
                            className="text-warning small fw-semibold"
                            title={`Missing recommended: ${missingFields.join(', ')}`}
                            style={{ cursor: 'help' }}
                        >
                            <i className="fas fa-exclamation-triangle me-1"></i>
                            <span className="d-none d-lg-inline">Missing: {missingFields.join(', ')}</span>
                        </span>
                    )}
                </div>

                {/* Visible horizontal status choices */}
                <div className="d-flex flex-wrap align-items-center gap-1 gap-sm-2">
                    {options.map((opt) => {
                        const isSelected = status === opt.value;
                        return (
                            <label
                                key={opt.value}
                                className={`d-inline-flex align-items-center gap-1 px-2 py-1 rounded-pill border small mb-0 ${
                                    isSelected ? 'border-primary bg-primary bg-opacity-10 fw-semibold text-primary' : 'border-secondary-subtle text-secondary'
                                }`}
                                style={{ cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.15s ease' }}
                            >
                                <Form.Check
                                    type="radio"
                                    name="publish-status-radio"
                                    id={`publish-status-${opt.value}`}
                                    checked={isSelected}
                                    onChange={() => onStatusChange(opt.value)}
                                    className="m-0"
                                />
                                <span>{opt.label}</span>
                            </label>
                        );
                    })}
                </div>

                {/* Inline Schedule Date & Time when Schedule is selected */}
                {status === 'scheduled' && (
                    <div className="d-flex align-items-center gap-2">
                        <Form.Control
                            type="datetime-local"
                            size="sm"
                            name="newsSchedule"
                            value={newsSchedule || ''}
                            onChange={(e) => onScheduleChange(e.target.value)}
                            required
                            style={{ width: 'auto', minWidth: '185px' }}
                        />
                        {countdown && (
                            <span className={`small text-nowrap ${countdown.isPast ? 'text-danger' : 'text-info'}`}>
                                {countdown.text}
                            </span>
                        )}
                    </div>
                )}

                {/* Action buttons */}
                <div className="d-flex align-items-center gap-2">
                    {onSaveDraft && status !== 'draft' && (
                        <Button
                            type="button"
                            size="sm"
                            variant="outline-secondary"
                            disabled={loading}
                            onClick={onSaveDraft}
                            title="Save as Draft (Ctrl+S)"
                            style={{ whiteSpace: 'nowrap' }}
                        >
                            Save Draft
                        </Button>
                    )}
                    <Button
                        type="submit"
                        size="sm"
                        form={formId}
                        variant={getPrimaryVariant()}
                        className="fw-semibold px-3"
                        disabled={loading || scheduleMissing}
                        style={{ whiteSpace: 'nowrap' }}
                    >
                        {getPrimaryLabel()}
                    </Button>
                </div>
            </div>
        </div>
    );
}

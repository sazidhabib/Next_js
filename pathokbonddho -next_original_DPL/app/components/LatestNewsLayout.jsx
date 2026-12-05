"use client";
import React from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import LoadMoreNews from './LoadMoreNews';
import MostReadWidget from './widgets/MostReadWidget';

const LatestNewsLayout = () => {
    return (
        <div className="py-4 bg-white custom-font">
            <Container>
                <Row className="g-4 align-items-start">
                    <Col xs={12} lg={8}>
                        <LoadMoreNews isLatest={true} title="সর্বশেষ" noContainer={true} />
                    </Col>
                    <Col xs={12} lg={4}>
                        <div className="sticky-lg-top" style={{ top: '80px', zIndex: 1 }}>
                            <MostReadWidget limit={6} />
                        </div>
                    </Col>
                </Row>
            </Container>
        </div>
    );
};

export default LatestNewsLayout;

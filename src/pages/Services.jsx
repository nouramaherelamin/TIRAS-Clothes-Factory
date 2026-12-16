import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight } from 'react-icons/fi';
import { api } from '../api/client';
import { getIcon } from '../data/iconMap';
import p4 from '../assets/images/P4.jpg';
import p9 from '../assets/images/P9.jpg';
import p11 from '../assets/images/P11.jpg';
import p12 from '../assets/images/P12.jpg';
import p14 from '../assets/images/P14.webp';
import p20 from '../assets/images/P20.webp';

const serviceImages = [p4, p9, p11, p12, p14, p20];

const Services = () => {
  const [services, setServices] = useState([]);
  const [activeService, setActiveService] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/api/content/services')
      .then((res) => {
        if (!active) return;
        const list = res.services || [];
        setServices(list);
        if (list[0]) setActiveService(list[0].id);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const currentIndex = Math.max(0, services.findIndex((s) => s.id === activeService));
  const current = services[currentIndex] || services[0];

  return (
    <main style={{ paddingTop: '80px', backgroundColor: '#FAF9F6', minHeight: '100vh' }}>
      <section style={{ backgroundColor: '#FAF9F6', padding: '5rem 0 4rem' }}>
        <div className="container">
          <div className="row">
            <div className="col-lg-8">
              <span className="d-inline-flex align-items-center mb-3" style={{ color: 'var(--color-primary)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                What We Offer
              </span>
              <h1 className="mb-0 font-sans text-dark" style={{ fontWeight: 800, letterSpacing: '-0.02em', fontSize: 'clamp(2.6rem, 5.5vw, 4.5rem)', lineHeight: 1 }}>
                END-TO-END <span className="editorial-italic" style={{ color: 'var(--color-primary)' }}>Manufacturing</span>
              </h1>
              <p className="mt-3" style={{ color: '#555', fontSize: '1.05rem', lineHeight: 1.75, maxWidth: '560px' }}>
                Comprehensive textile and garment services tailored to modern international brands — backed by TIRAZ floor operations.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section style={{ padding: '4rem 0 6rem', backgroundColor: '#FFFFFF' }}>
        <div className="container">
          {loading ? (
            <div className="py-5 text-center text-muted">Loading factory services...</div>
          ) : services.length === 0 ? (
            <div className="py-5 text-center text-muted">No services configured yet.</div>
          ) : (
            <div className="row gy-4 align-items-start">
              <div className="col-lg-4">
                <div style={{ position: 'sticky', top: '100px' }}>
                  <p className="font-sans fw-bold small text-uppercase mb-3" style={{ letterSpacing: '0.12em', color: 'var(--color-primary)' }}>
                    Our Capabilities
                  </p>
                  {services.map((svc) => {
                    const Icon = getIcon(svc.iconKey);
                    const isActive = current?.id === svc.id;
                    return (
                      <button
                        key={svc.id}
                        type="button"
                        onClick={() => setActiveService(svc.id)}
                        className="d-flex align-items-center w-100 text-start border-0 mb-2 rounded"
                        style={{
                          padding: '1rem 1.25rem',
                          backgroundColor: isActive ? 'var(--color-primary)' : '#FAF9F6',
                          color: isActive ? '#fff' : 'var(--color-dark)',
                          cursor: 'pointer',
                          gap: '0.85rem',
                          fontFamily: 'var(--font-sans)',
                          fontWeight: 600,
                        }}
                      >
                        <Icon size={18} />
                        <span>{svc.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="col-lg-8 ps-lg-4">
                {current && (
                  <div className="bg-white rounded border shadow-sm overflow-hidden">
                    <img
                      src={serviceImages[currentIndex % serviceImages.length]}
                      alt={current.title}
                      style={{ width: '100%', height: '380px', objectFit: 'cover', display: 'block' }}
                    />
                    <div className="p-4 p-md-5">
                      <h2 className="font-sans fw-bold mb-3">{current.title}</h2>
                      <p style={{ color: '#555', fontSize: '1.02rem', lineHeight: 1.8, marginBottom: '2rem' }}>
                        {current.description}
                      </p>
                      <div className="d-flex gap-3 flex-wrap">
                        <Link
                          to="/custom-manufacturing"
                          className="btn text-white font-sans fw-bold text-uppercase px-4 py-3 d-inline-flex align-items-center gap-2"
                          style={{ backgroundColor: 'var(--color-primary)', fontSize: '0.82rem', letterSpacing: '0.08em' }}
                        >
                          Start Custom Request <FiArrowRight size={15} />
                        </Link>
                        <Link
                          to="/contact"
                          className="btn btn-outline-dark font-sans fw-bold text-uppercase px-4 py-3"
                          style={{ fontSize: '0.82rem', letterSpacing: '0.08em' }}
                        >
                          Contact Sales
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
};

export default Services;

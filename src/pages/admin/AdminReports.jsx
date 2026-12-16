import React, { useState, useEffect } from 'react';
import { FiDownload } from 'react-icons/fi';
import { api } from '../../api/client';

const AdminReports = () => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams();
    if (dateFrom) qs.set('dateFrom', dateFrom);
    if (dateTo) qs.set('dateTo', dateTo);
    api
      .get(`/api/reports/analytics${qs.toString() ? `?${qs}` : ''}`)
      .then((res) => {
        if (active) setReport(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dateFrom, dateTo]);

  const exportCsv = (type) => {
    window.open(`/api/reports/export?type=${type}`, '_blank');
  };

  if (loading && !report) return <div className="py-5 text-center text-muted">Generating reports from database...</div>;

  const s = report?.salesSummary || {};
  const inv = report?.inventorySummary || {};
  const mfg = report?.manufacturingSummary || {};
  const qc = report?.qualitySummary || {};
  const dlv = report?.deliverySummary || {};

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <h4 className="fw-bold mb-1">Factory Reports &amp; Analytics</h4>
          <p className="text-muted small mb-0">Real-time database reporting with CSV export across sales, inventory, manufacturing, QC, and deliveries.</p>
        </div>
        <div className="d-flex gap-2 align-items-center flex-wrap">
          <input type="date" className="form-control form-control-sm" style={{ width: 'auto' }} value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          <span className="small text-muted">to</span>
          <input type="date" className="form-control form-control-sm" style={{ width: 'auto' }} value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
      </div>

      {/* CSV Export Bar */}
      <div className="bg-white p-3 rounded border shadow-sm mb-4 d-flex flex-wrap gap-2 align-items-center">
        <span className="small fw-bold text-uppercase text-muted me-2">Export CSV:</span>
        {[
          { key: 'sales', label: 'Sales' },
          { key: 'inventory', label: 'Full Inventory' },
          { key: 'movements', label: 'Stock Movements' },
          { key: 'low_stock', label: 'Low Stock' },
          { key: 'overstock', label: 'Overstock' },
          { key: 'quality', label: 'Quality Control' },
          { key: 'deliveries', label: 'Deliveries' },
        ].map((ex) => (
          <button key={ex.key} onClick={() => exportCsv(ex.key)} className="btn btn-sm btn-outline-dark d-inline-flex align-items-center gap-1">
            <FiDownload size={12} /> {ex.label}
          </button>
        ))}
      </div>

      {/* Executive Summary Cards */}
      <div className="row g-3 mb-4">
        <div className="col-md-3">
          <div className="bg-white p-3 rounded border shadow-sm">
            <div className="small text-muted text-uppercase">Gross Revenue</div>
            <div className="fs-4 fw-bold" style={{ color: 'var(--color-primary)' }}>${Number(s.totalRevenue || 0).toLocaleString()}</div>
            <div className="small text-muted">Profit: ${Number(s.grossProfit || 0).toLocaleString()}</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="bg-white p-3 rounded border shadow-sm">
            <div className="small text-muted text-uppercase">Inventory Value (Cost)</div>
            <div className="fs-4 fw-bold">${Number(inv.stockValueAtCost || 0).toLocaleString()}</div>
            <div className="small text-muted">{inv.availableUnits} avail / {inv.totalUnits} total</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="bg-white p-3 rounded border shadow-sm">
            <div className="small text-muted text-uppercase">Manufacturing &amp; Production</div>
            <div className="fs-4 fw-bold">{mfg.totalProductionOrders || 0} Runs</div>
            <div className="small text-muted">{mfg.delayedProductionCount || 0} delayed &bull; {mfg.totalRequests || 0} requests</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="bg-white p-3 rounded border shadow-sm">
            <div className="small text-muted text-uppercase">QC &amp; Deliveries</div>
            <div className="fs-4 fw-bold">{qc.passed || 0}/{qc.totalInspections || 0} QC Pass</div>
            <div className="small text-muted">{dlv.delivered || 0}/{dlv.totalDeliveries || 0} Delivered</div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        {/* Category Performance */}
        <div className="col-lg-6">
          <div className="bg-white p-4 rounded border shadow-sm">
            <h6 className="fw-bold text-uppercase small mb-3">Category Sales Performance</h6>
            {(report?.categoryPerformance || []).length === 0 ? (
              <p className="text-muted small mb-0">No sales recorded in this period.</p>
            ) : (
              <table className="table table-sm mb-0">
                <thead className="table-light">
                  <tr><th>Category</th><th className="text-end">Units</th><th className="text-end">Revenue</th><th className="text-end">Gross Profit</th></tr>
                </thead>
                <tbody>
                  {report.categoryPerformance.map((c) => (
                    <tr key={c.categoryName}>
                      <td className="fw-semibold small">{c.categoryName}</td>
                      <td className="text-end small">{c.unitsSold}</td>
                      <td className="text-end small">${c.revenue.toFixed(2)}</td>
                      <td className="text-end small text-success fw-semibold">${c.profit.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Top Products */}
        <div className="col-lg-6">
          <div className="bg-white p-4 rounded border shadow-sm">
            <h6 className="fw-bold text-uppercase small mb-3">Product Sales Performance</h6>
            {(report?.productPerformance || []).length === 0 ? (
              <p className="text-muted small mb-0">No product sales recorded in this period.</p>
            ) : (
              <table className="table table-sm mb-0">
                <thead className="table-light">
                  <tr><th>Product</th><th className="text-end">Units</th><th className="text-end">Revenue</th></tr>
                </thead>
                <tbody>
                  {report.productPerformance.slice(0, 8).map((p) => (
                    <tr key={p.productId}>
                      <td className="small fw-semibold">{p.productName}</td>
                      <td className="text-end small">{p.unitsSold}</td>
                      <td className="text-end small fw-bold">${p.revenue.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Formulas documentation */}
        <div className="col-12">
          <div className="bg-white p-4 rounded border shadow-sm">
            <h6 className="fw-bold text-uppercase small mb-2">Metric Calculation Formulas</h6>
            <ul className="small text-muted mb-0">
              {Object.entries(report?.formulas || {}).map(([k, v]) => (
                <li key={k}><strong>{k}:</strong> <code>{v}</code></li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminReports;

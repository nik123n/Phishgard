import React from 'react';
import './TrendChart.css';

const TrendChart = ({ data }) => {
  if (!data || data.length === 0) {
    return <div className="trend-chart-empty">No scan data yet</div>;
  }

  const maxValue = Math.max(...data.map(d => d.phishing + d.safe), 1);

  return (
    <div className="trend-chart">
      <div className="chart-bars">
        {data.map((item, index) => {
          const phishingPct = (item.phishing / maxValue) * 100;
          const safePct     = (item.safe    / maxValue) * 100;

          const date    = new Date(item.date + 'T00:00:00');
          const dayLabel = date.toLocaleDateString('en-US', { weekday: 'short' });
          const dateNum  = date.getDate();

          return (
            <div key={index} className="chart-bar-container">
              <div className="chart-bar-wrapper" style={{ height: '160px' }}>
                {/* Phishing on top */}
                {item.phishing > 0 && (
                  <div
                    className="chart-bar chart-bar-phishing"
                    style={{ height: `${phishingPct}%` }}
                  >
                    <span className="bar-tooltip">Phishing: {item.phishing}</span>
                  </div>
                )}
                {/* Safe on bottom */}
                {item.safe > 0 && (
                  <div
                    className="chart-bar chart-bar-safe"
                    style={{ height: `${safePct}%` }}
                  >
                    <span className="bar-tooltip">Safe: {item.safe}</span>
                  </div>
                )}
                {/* Empty bar placeholder */}
                {item.phishing === 0 && item.safe === 0 && (
                  <div style={{ height: '4px', background: 'rgba(139,92,246,0.1)', borderRadius: 4, width: '100%' }} />
                )}
              </div>
              <div className="chart-label">
                <div className="chart-day">{dayLabel}</div>
                <div className="chart-date">{dateNum}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="chart-legend">
        <div className="legend-item">
          <span className="legend-color legend-phishing" />
          <span>Phishing</span>
        </div>
        <div className="legend-item">
          <span className="legend-color legend-safe" />
          <span>Safe</span>
        </div>
      </div>
    </div>
  );
};

export default TrendChart;

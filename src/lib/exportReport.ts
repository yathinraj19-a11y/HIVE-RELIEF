import { jsPDF } from 'jspdf';
import type { Facility, ReliefOrder, SOSRequest, SwarmMetrics, Vehicle } from '@/types/swarm';

/**
 * Exports active relief orders and SOS queue events as a downloadable CSV report.
 */
export function exportIncidentCsv(
  scenarioName: string,
  tick: number,
  orders: ReliefOrder[],
  sosRequests: SOSRequest[]
) {
  const rows: string[] = [
    'RecordType,ID,Status,PriorityOrUrgency,Vehicle,OriginOrCategory,DestinationOrPeople,RiskScore,ETA_Min',
  ];

  for (const o of orders) {
    rows.push(
      [
        'ORDER',
        o.id,
        o.status,
        o.priority,
        o.vehicleCallsign,
        `"${o.fromFacilityName}"`,
        `"${o.toLabel}"`,
        o.riskScore.toFixed(2),
        o.route.durationMin,
      ].join(',')
    );
  }

  for (const s of sosRequests.filter((x) => x.createdTick <= tick)) {
    rows.push(
      [
        'SOS',
        s.id,
        s.status,
        s.urgencyScore,
        s.assignedVehicleId ?? 'UNASSIGNED',
        s.category,
        `${s.peopleCount} people`,
        '-',
        '-',
      ].join(',')
    );
  }

  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `hive-relief-report-${scenarioName.toLowerCase().replace(/\s+/g, '-')}-t${tick}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Generates and downloads a formatted PDF incident summary using `jspdf`.
 */
export function exportIncidentPdf(
  scenarioName: string,
  tick: number,
  metrics: SwarmMetrics,
  orders: ReliefOrder[],
  vehicles: Vehicle[],
  facilities: Facility[]
) {
  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.setTextColor(236, 72, 153);
  doc.text('HIVE RELIEF — Emergency Operations Incident Report', 14, 20);

  doc.setFontSize(10);
  doc.setTextColor(80, 80, 80);
  doc.text(`Scenario: ${scenarioName}   |   Simulation Tick: T+${tick * 2} min   |   Generated: ${new Date().toLocaleString()}`, 14, 28);

  doc.setDrawColor(236, 72, 153);
  doc.line(14, 32, 196, 32);

  doc.setFontSize(12);
  doc.setTextColor(20, 20, 20);
  doc.text('Swarm Resilience & Operational Summary', 14, 41);

  doc.setFontSize(10);
  const summaryLines = [
    `Resilience Score: ${metrics.resilienceScore} / 100`,
    `Lives Reached: ${metrics.livesReached.toLocaleString()}`,
    `Avg Swarm Response Time: ${metrics.avgResponseTimeMin} min (No-Swarm Baseline: ${metrics.baselineResponseTimeMin} min)`,
    `Supply Coverage: ${metrics.supplyCoveragePct}% across ${facilities.length} facilities`,
    `Routes Auto-Replanned: ${metrics.routesReplanned}`,
    `Active Vehicles: ${vehicles.filter((v) => v.status === 'en_route').length} / ${vehicles.length}`,
  ];
  summaryLines.forEach((line, i) => {
    doc.text(line, 14, 49 + i * 6);
  });

  doc.setFontSize(12);
  doc.text('Recent Autonomous Relief Orders', 14, 92);

  doc.setFontSize(9);
  let y = 100;
  orders.slice(-14).forEach((o) => {
    if (y > 275) {
      doc.addPage();
      y = 20;
    }
    doc.text(
      `${o.id} | ${o.vehicleCallsign} | ${o.status.toUpperCase()} | ${o.fromFacilityName.slice(0, 22)} -> ${o.toLabel.slice(0, 22)} | Risk ${o.riskScore.toFixed(2)}`,
      14,
      y
    );
    y += 6;
  });

  doc.save(`hive-relief-incident-t${tick}.pdf`);
}


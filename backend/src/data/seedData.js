// Deterministic synthetic seed data for demo reproducibility
const { v4: uuidv4 } = require('uuid');

const now = new Date();
const h = (hours) => new Date(now.getTime() + hours * 3600000).toISOString();
const hago = (hours) => new Date(now.getTime() - hours * 3600000).toISOString();

const berths = [
  { berth_id: 'B-01', name: 'Berth Alpha', capacity: 'LARGE', max_draft: 14.5, length: 320, occupancy: 0.72, status: 'OCCUPIED', compatible_types: ['CONTAINER', 'BULK'], current_vessel: 'V-101' },
  { berth_id: 'B-02', name: 'Berth Beta',  capacity: 'LARGE', max_draft: 14.0, length: 300, occupancy: 0.62, status: 'AVAILABLE', compatible_types: ['CONTAINER', 'TANKER'], current_vessel: null },
  { berth_id: 'B-03', name: 'Berth Gamma', capacity: 'MEDIUM', max_draft: 11.5, length: 220, occupancy: 0.88, status: 'OCCUPIED', compatible_types: ['CONTAINER', 'RO-RO'], current_vessel: 'V-103' },
  { berth_id: 'B-04', name: 'Berth Delta', capacity: 'SMALL',  max_draft: 8.5,  length: 160, occupancy: 0.45, status: 'AVAILABLE', compatible_types: ['BULK', 'BREAK-BULK'], current_vessel: null },
  { berth_id: 'B-05', name: 'Berth Epsilon', capacity: 'LARGE', max_draft: 15.0, length: 350, occupancy: 0.91, status: 'OCCUPIED', compatible_types: ['TANKER', 'BULK'], current_vessel: 'V-105' },
];

const vessels = [
  { vessel_id: 'V-101', name: 'MV Gujarat Star',  type: 'CONTAINER', size: 'LARGE',  eta: h(2),    etd: h(10),  cargo_volume: 1240, priority: 'HIGH',   berth: 'B-01', status: 'INBOUND',   delay_minutes: 120, draft: 13.2 },
  { vessel_id: 'V-102', name: 'MV Ocean Pearl',   type: 'CONTAINER', size: 'LARGE',  eta: h(3.5),  etd: h(12),  cargo_volume: 980,  priority: 'MEDIUM', berth: 'B-01', status: 'INBOUND',   delay_minutes: 0,   draft: 12.8 },
  { vessel_id: 'V-103', name: 'MV Surat Express', type: 'CONTAINER', size: 'MEDIUM', eta: hago(2), etd: h(6),   cargo_volume: 620,  priority: 'HIGH',   berth: 'B-03', status: 'BERTHED',   delay_minutes: 35,  draft: 10.9 },
  { vessel_id: 'V-104', name: 'MV Kandla Freight',type: 'BULK',      size: 'LARGE',  eta: h(5),    etd: h(14),  cargo_volume: 2100, priority: 'MEDIUM', berth: 'B-02', status: 'INBOUND',   delay_minutes: 0,   draft: 13.8 },
  { vessel_id: 'V-105', name: 'MV Trident Ace',   type: 'TANKER',    size: 'LARGE',  eta: hago(6), etd: h(4),   cargo_volume: 3200, priority: 'CRITICAL', berth: 'B-05', status: 'BERTHED', delay_minutes: 0,   draft: 14.7 },
  { vessel_id: 'V-106', name: 'MV Coastal Breeze',type: 'RO-RO',     size: 'MEDIUM', eta: h(8),    etd: h(18),  cargo_volume: 450,  priority: 'LOW',    berth: 'B-03', status: 'SCHEDULED', delay_minutes: 0,  draft: 10.1 },
  { vessel_id: 'V-107', name: 'MV Baroda Link',   type: 'BULK',      size: 'SMALL',  eta: h(12),   etd: h(20),  cargo_volume: 780,  priority: 'MEDIUM', berth: 'B-04', status: 'SCHEDULED', delay_minutes: 0,  draft: 7.9 },
];

const cargo = [
  { cargo_id: 'C-201', vessel_id: 'V-101', type: 'CONTAINER', quantity: 42, unit: 'TEU', priority: 'HIGH',     customs_status: 'CLEARED',  yard_location: 'Y-A3', readiness: 'READY',   delivery_deadline: h(24), owner: 'Adani Logistics' },
  { cargo_id: 'C-202', vessel_id: 'V-101', type: 'CONTAINER', quantity: 18, unit: 'TEU', priority: 'HIGH',     customs_status: 'CLEARED',  yard_location: 'Y-A4', readiness: 'READY',   delivery_deadline: h(20), owner: 'DP World India' },
  { cargo_id: 'C-203', vessel_id: 'V-101', type: 'BULK',      quantity: 380, unit: 'MT', priority: 'MEDIUM',   customs_status: 'PENDING',  yard_location: 'Y-B1', readiness: 'PARTIAL', delivery_deadline: h(30), owner: 'Gujarat Ambuja' },
  { cargo_id: 'C-204', vessel_id: 'V-102', type: 'CONTAINER', quantity: 55, unit: 'TEU', priority: 'MEDIUM',   customs_status: 'CLEARED',  yard_location: 'Y-A5', readiness: 'READY',   delivery_deadline: h(36), owner: 'Maersk India' },
  { cargo_id: 'C-205', vessel_id: 'V-102', type: 'CONTAINER', quantity: 23, unit: 'TEU', priority: 'LOW',      customs_status: 'CLEARED',  yard_location: 'Y-B2', readiness: 'READY',   delivery_deadline: h(48), owner: 'CMA CGM' },
  { cargo_id: 'C-206', vessel_id: 'V-103', type: 'CONTAINER', quantity: 31, unit: 'TEU', priority: 'HIGH',     customs_status: 'HOLD',     yard_location: 'Y-C1', readiness: 'BLOCKED', delivery_deadline: h(12), owner: 'Hapag-Lloyd India' },
  { cargo_id: 'C-207', vessel_id: 'V-103', type: 'CONTAINER', quantity: 17, unit: 'TEU', priority: 'MEDIUM',   customs_status: 'CLEARED',  yard_location: 'Y-C2', readiness: 'READY',   delivery_deadline: h(18), owner: 'MSC India' },
  { cargo_id: 'C-208', vessel_id: 'V-104', type: 'BULK',      quantity: 1200, unit: 'MT', priority: 'HIGH',    customs_status: 'CLEARED',  yard_location: 'Y-D1', readiness: 'READY',   delivery_deadline: h(40), owner: 'JSPL Logistics' },
  { cargo_id: 'C-209', vessel_id: 'V-104', type: 'BULK',      quantity: 900,  unit: 'MT', priority: 'MEDIUM',  customs_status: 'PENDING',  yard_location: 'Y-D2', readiness: 'PARTIAL', delivery_deadline: h(50), owner: 'SAIL Distribution' },
  { cargo_id: 'C-210', vessel_id: 'V-105', type: 'LIQUID',    quantity: 3200, unit: 'KL', priority: 'CRITICAL', customs_status: 'CLEARED', yard_location: 'Y-E1', readiness: 'READY',   delivery_deadline: h(8),  owner: 'HPCL Gujarat' },
  { cargo_id: 'C-211', vessel_id: 'V-101', type: 'CONTAINER', quantity: 28, unit: 'TEU', priority: 'HIGH',     customs_status: 'PENDING',  yard_location: 'Y-A6', readiness: 'PARTIAL', delivery_deadline: h(22), owner: 'Reliance Retail' },
  { cargo_id: 'C-212', vessel_id: 'V-106', type: 'RO-RO',     quantity: 145, unit: 'UNITS', priority: 'MEDIUM', customs_status: 'CLEARED', yard_location: 'Y-F1', readiness: 'READY',  delivery_deadline: h(72), owner: 'Maruti Suzuki Export' },
];

const trucks = [
  { truck_id: 'T-101', cargo_id: 'C-201', driver: 'Ramesh Patel',   eta: h(1),   appointment: h(1.5),  gate: 'G-1', status: 'SCHEDULED', waiting_time: 0,  plate: 'GJ-01-AB-1234' },
  { truck_id: 'T-102', cargo_id: 'C-202', driver: 'Suresh Shah',    eta: h(1.2), appointment: h(1.5),  gate: 'G-1', status: 'SCHEDULED', waiting_time: 0,  plate: 'GJ-05-CD-5678' },
  { truck_id: 'T-103', cargo_id: 'C-204', driver: 'Mahesh Trivedi', eta: h(2),   appointment: h(2),    gate: 'G-2', status: 'SCHEDULED', waiting_time: 0,  plate: 'MH-12-EF-9012' },
  { truck_id: 'T-104', cargo_id: 'C-207', driver: 'Dinesh Kumar',   eta: h(0.5), appointment: h(0.5),  gate: 'G-2', status: 'AT_GATE',   waiting_time: 22, plate: 'GJ-18-GH-3456' },
  { truck_id: 'T-105', cargo_id: 'C-208', driver: 'Vijay Singh',    eta: h(3),   appointment: h(3),    gate: 'G-3', status: 'SCHEDULED', waiting_time: 0,  plate: 'RJ-14-IJ-7890' },
  { truck_id: 'T-106', cargo_id: 'C-210', driver: 'Anil Verma',     eta: h(0.2), appointment: h(0.2),  gate: 'G-3', status: 'AT_GATE',   waiting_time: 8,  plate: 'GJ-01-KL-2345' },
  { truck_id: 'T-107', cargo_id: 'C-203', driver: 'Pravin Joshi',   eta: h(4),   appointment: h(4),    gate: 'G-1', status: 'SCHEDULED', waiting_time: 0,  plate: 'GJ-09-MN-6789' },
  { truck_id: 'T-108', cargo_id: 'C-211', driver: 'Harish Desai',   eta: h(2.5), appointment: h(2.5),  gate: 'G-2', status: 'SCHEDULED', waiting_time: 0,  plate: 'GJ-05-OP-0123' },
  { truck_id: 'T-109', cargo_id: 'C-206', driver: 'Nitin Mehta',    eta: h(1.8), appointment: h(1.8),  gate: 'G-2', status: 'SCHEDULED', waiting_time: 0,  plate: 'GJ-03-QR-4567' },
  { truck_id: 'T-110', cargo_id: 'C-201', driver: 'Kiran Bhatt',    eta: h(2.2), appointment: h(2.5),  gate: 'G-1', status: 'SCHEDULED', waiting_time: 0,  plate: 'GJ-01-ST-8901' },
  { truck_id: 'T-111', cargo_id: 'C-202', driver: 'Rajesh Rao',     eta: h(3),   appointment: h(3),    gate: 'G-1', status: 'SCHEDULED', waiting_time: 0,  plate: 'GJ-07-UV-2345' },
  { truck_id: 'T-112', cargo_id: 'C-204', driver: 'Santosh Nair',   eta: h(3.2), appointment: h(3.5),  gate: 'G-2', status: 'SCHEDULED', waiting_time: 0,  plate: 'KL-11-WX-6789' },
];

const documents = [
  { doc_id: 'D-301', cargo_id: 'C-201', doc_type: 'BILL_OF_LADING',   status: 'VERIFIED',  missing_fields: [],                         verified_at: hago(3) },
  { doc_id: 'D-302', cargo_id: 'C-201', doc_type: 'COMMERCIAL_INVOICE',status: 'VERIFIED',  missing_fields: [],                         verified_at: hago(2) },
  { doc_id: 'D-303', cargo_id: 'C-201', doc_type: 'PACKING_LIST',      status: 'VERIFIED',  missing_fields: [],                         verified_at: hago(2) },
  { doc_id: 'D-304', cargo_id: 'C-203', doc_type: 'BILL_OF_LADING',   status: 'VERIFIED',  missing_fields: [],                         verified_at: hago(5) },
  { doc_id: 'D-305', cargo_id: 'C-203', doc_type: 'COMMERCIAL_INVOICE',status: 'PENDING',   missing_fields: ['HS_CODE', 'UNIT_PRICE'],   verified_at: null },
  { doc_id: 'D-306', cargo_id: 'C-203', doc_type: 'CUSTOMS_DECLARATION',status: 'MISSING',  missing_fields: ['ALL'],                    verified_at: null },
  { doc_id: 'D-307', cargo_id: 'C-206', doc_type: 'BILL_OF_LADING',   status: 'VERIFIED',  missing_fields: [],                         verified_at: hago(4) },
  { doc_id: 'D-308', cargo_id: 'C-206', doc_type: 'COMMERCIAL_INVOICE',status: 'VERIFIED',  missing_fields: [],                         verified_at: hago(3) },
  { doc_id: 'D-309', cargo_id: 'C-206', doc_type: 'PACKING_LIST',      status: 'MISSING',   missing_fields: ['ALL'],                    verified_at: null },
  { doc_id: 'D-310', cargo_id: 'C-206', doc_type: 'CUSTOMS_DECLARATION',status: 'PENDING',  missing_fields: ['SIGNATURE', 'STAMP'],     verified_at: null },
  { doc_id: 'D-311', cargo_id: 'C-209', doc_type: 'BILL_OF_LADING',   status: 'VERIFIED',  missing_fields: [],                         verified_at: hago(1) },
  { doc_id: 'D-312', cargo_id: 'C-209', doc_type: 'COMMERCIAL_INVOICE',status: 'VERIFIED',  missing_fields: [],                         verified_at: hago(1) },
  { doc_id: 'D-313', cargo_id: 'C-209', doc_type: 'PACKING_LIST',      status: 'PENDING',   missing_fields: ['WEIGHT_CERTIFICATE'],     verified_at: null },
  { doc_id: 'D-314', cargo_id: 'C-211', doc_type: 'BILL_OF_LADING',   status: 'VERIFIED',  missing_fields: [],                         verified_at: hago(2) },
  { doc_id: 'D-315', cargo_id: 'C-211', doc_type: 'COMMERCIAL_INVOICE',status: 'PENDING',   missing_fields: ['CONSIGNEE_ADDRESS'],      verified_at: null },
];

const alerts = [
  { alert_id: 'A-001', severity: 'CRITICAL', type: 'BERTH_CONFLICT',     title: 'Berth conflict: V-101 & V-102',      message: 'MV Gujarat Star delay creates berth conflict at B-01 with MV Ocean Pearl ETA 03:30', affected: ['V-101','V-102','B-01','C-201','C-202','C-204','T-101','T-102','T-103'], timestamp: hago(0.1), acknowledged: false, agent: 'VESSEL_AGENT' },
  { alert_id: 'A-002', severity: 'HIGH',     type: 'CARGO_DELAY',        title: 'Cargo readiness at risk: C-211',     message: 'C-211 documentation incomplete — delivery deadline at risk', affected: ['C-211','T-108','V-101'], timestamp: hago(0.3), acknowledged: false, agent: 'CARGO_AGENT' },
  { alert_id: 'A-003', severity: 'HIGH',     type: 'DOCUMENTATION_MISSING', title: 'Missing docs: Cargo C-206',       message: 'Packing list missing for C-206. Cargo on customs HOLD. 31 TEU blocked.', affected: ['C-206','D-309','T-109'], timestamp: hago(0.5), acknowledged: false, agent: 'CUSTOMS_AGENT' },
  { alert_id: 'A-004', severity: 'MEDIUM',   type: 'GATE_CONGESTION',    title: 'Gate G-2 congestion predicted',     message: '31 trucks scheduled within 60 min window. G-2 utilization projected at 91%.', affected: ['G-2','T-103','T-108','T-109','T-112'], timestamp: hago(0.2), acknowledged: false, agent: 'TRUCK_AGENT' },
  { alert_id: 'A-005', severity: 'MEDIUM',   type: 'YARD_PRESSURE',      title: 'Yard section Y-A approaching capacity', message: 'Y-A yard blocks 78% utilized. Incoming V-101 cargo may face placement issues.', affected: ['Y-A3','Y-A4','Y-A5','Y-A6','C-201','C-202'], timestamp: hago(0.4), acknowledged: true, agent: 'CARGO_AGENT' },
  { alert_id: 'A-006', severity: 'LOW',      type: 'ETA_DEVIATION',      title: 'V-103 ETD extended by 35 min',      message: 'MV Surat Express handling operations extended due to equipment delay.', affected: ['V-103','B-03'], timestamp: hago(1), acknowledged: true, agent: 'VESSEL_AGENT' },
];

const recommendations = [
  {
    rec_id: 'R-001',
    type: 'BERTH_REALLOCATION',
    status: 'PENDING',
    priority: 'CRITICAL',
    title: 'Reallocate MV Gujarat Star to Berth Beta',
    description: 'MV Gujarat Star is arriving 2 hours late. Its current allocation at Berth Alpha will create a 75-minute conflict with MV Ocean Pearl. Reallocating to Berth Beta eliminates the conflict and reduces average vessel waiting time by 52 minutes.',
    agents_involved: ['VESSEL_AGENT', 'CARGO_AGENT', 'TRUCK_AGENT', 'CONTROL_AGENT'],
    confidence: 0.87,
    affected_entities: { vessels: ['V-101','V-102'], berths: ['B-01','B-02'], cargo: ['C-201','C-202','C-203','C-211'], trucks: ['T-101','T-102','T-108'] },
    expected_impact: { vessel_waiting_reduction_min: 52, truck_delay_reduction_min: 18, yard_congestion_change_pct: -6, berth_utilization_change_pct: 12 },
    why: [
      'Berth Alpha current occupancy: 94% — no capacity window for delayed V-101',
      'Berth Beta current occupancy: 62% — available for allocation',
      'MV Gujarat Star ETA conflict window: 78 minutes with MV Ocean Pearl',
      'Cargo priority for V-101 shipment: HIGH',
      'Berth Beta is compatible with V-101 vessel type (CONTAINER) and draft (13.2m < 14.0m)'
    ],
    risks: ['Berth Beta crane equipment may require 15-minute setup', 'Slight increase in pilotage cost for alternate berth'],
    created_at: hago(0.05),
    approved_at: null,
    approved_by: null,
  },
];

const kpiHistory = Array.from({ length: 24 }, (_, i) => ({
  hour: i,
  vessel_turnaround_min: 180 + Math.round(Math.sin(i * 0.4) * 40 + Math.random() * 20),
  truck_turnaround_min: 45 + Math.round(Math.sin(i * 0.5) * 12 + Math.random() * 8),
  berth_utilization_pct: 65 + Math.round(Math.sin(i * 0.3) * 18 + Math.random() * 5),
  yard_utilization_pct: 70 + Math.round(Math.sin(i * 0.35) * 12 + Math.random() * 6),
  gate_throughput: 28 + Math.round(Math.sin(i * 0.6) * 8 + Math.random() * 4),
  incidents: Math.max(0, Math.round(Math.sin(i * 0.8) * 3 + 2)),
}));

const gates = [
  { gate_id: 'G-1', name: 'Gate Alpha', status: 'OPEN', current_queue: 4, capacity_per_hour: 18, utilization_pct: 72, avg_processing_min: 8 },
  { gate_id: 'G-2', name: 'Gate Beta',  status: 'OPEN', current_queue: 9, capacity_per_hour: 18, utilization_pct: 91, avg_processing_min: 11 },
  { gate_id: 'G-3', name: 'Gate Gamma', status: 'OPEN', current_queue: 2, capacity_per_hour: 12, utilization_pct: 45, avg_processing_min: 7 },
];

module.exports = { berths, vessels, cargo, trucks, documents, alerts, recommendations, kpiHistory, gates };

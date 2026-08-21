import axios from 'axios';

const API = axios.create({ baseURL: '/api', timeout: 15000 });

export const getKPIs = () => API.get('/kpis');
export const getCongestion = () => API.get('/congestion');
export const getKPIHistory = () => API.get('/kpi-history');

export const getVessels = () => API.get('/vessels');
export const updateVessel = (id, data) => API.patch(`/vessels/${id}`, data);

export const getBerths = () => API.get('/berths');
export const getCargo = () => API.get('/cargo');
export const getTrucks = () => API.get('/trucks');
export const getGates = () => API.get('/gates');
export const getDocuments = () => API.get('/documents');
export const uploadDocument = (data) => API.post('/documents/upload', data);

export const getAlerts = () => API.get('/alerts');
export const acknowledgeAlert = (id) => API.patch(`/alerts/${id}/acknowledge`);

export const getRecommendations = () => API.get('/recommendations');
export const approveRecommendation = (id, user) => API.post(`/recommendations/${id}/approve`, { user });
export const rejectRecommendation = (id, user) => API.post(`/recommendations/${id}/reject`, { user });

export const getAgentLogs = () => API.get('/agents/logs');
export const runVesselAgent = (data) => API.post('/agents/run/vessel', data);
export const runCargoAgent = (data) => API.post('/agents/run/cargo', data);
export const runCustomsAgent = (data) => API.post('/agents/run/customs', data);
export const runTruckAgent = (data) => API.post('/agents/run/truck', data);
export const runOrchestration = (data) => API.post('/agents/run/orchestrate', data);

export const runSimulation = (data) => API.post('/simulate', data);
export const chatWithAssistant = (message, agent) => API.post('/assistant/chat', { message, agent });
export const triggerDemoDelay = () => API.post('/demo/trigger-delay');
export const getScenarios = () => API.get('/demo/scenarios');
export const triggerScenario = (scenario) => API.post('/demo/scenario', { scenario });
export const resetState = () => API.post('/reset');
export const getAuditLog = () => API.get('/audit');

// Exports
export const exportAgentLogs = (params) => API.get('/export/agent-logs', { params, responseType: 'blob' });
export const exportAuditLog = (params) => API.get('/export/audit', { params, responseType: 'blob' });
export const exportCargoState = () => API.get('/export/state', { responseType: 'blob' });
export const getIncidentReport = () => API.get('/incident-report');

// Granite Inspector
export const getGraniteLog = (params) => API.get('/granite/log', { params });

// Forecast
export const getForecast = (hours) => API.get('/forecast', { params: { hours } });

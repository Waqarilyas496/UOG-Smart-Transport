const API_BASE_URL = 'http://10.144.111.190:5194';

type ApiError = { message: string };

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => ({ message: 'Something went wrong' }))) as ApiError;
    throw new Error(errorBody.message || `Request failed with status ${response.status}`);
  }

  // 204 No Content has no body to parse
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export type AuthResponse = {
  token: string;
  userId: string;
  fullName: string;
  email: string;
  role: string;
};

export type LoginPayload = {
  email: string;
  password: string;
};

export function login(payload: LoginPayload): Promise<AuthResponse> {
  return request<AuthResponse>('/api/Auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
export type RegisterPayload = {
  fullName: string;
  email: string;
  password: string;
  role: 'Student' | 'Driver';
  phoneNumber?: string;
  rollNumber?: string;
  batch?: string;
  department?: string;
  semester?: number;
  licenseNumber?: string;
};

export function register(payload: RegisterPayload): Promise<AuthResponse> {
  return request<AuthResponse>('/api/Auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
export type DriverMe = {
  driverId: string;
  fullName: string;
  licenseNumber: string;
  busId: string | null;
  busNumber: string | null;
  routeId: string | null;
  routeName: string | null;
  activeTripId: string | null;
};

export type Trip = {
  id: string;
  busNumber: string;
  routeName: string;
  status: string;
};

function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export function getDriverMe(token: string): Promise<DriverMe> {
  return request<DriverMe>('/api/Drivers/me', { headers: authHeaders(token) });
}

export function startTrip(token: string, busId: string, routeId: string): Promise<Trip> {
  return request<Trip>('/api/Trips/start', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ busId, routeId }),
  });
}

export function endTrip(token: string, tripId: string): Promise<void> {
  return request<void>(`/api/Trips/${tripId}/end`, {
    method: 'POST',
    headers: authHeaders(token),
  });
}

export function sendLocation(
  token: string,
  tripId: string,
  data: {
    latitude: number;
    longitude: number;
    speed: number | null;
    heading: number | null;
    recordedAt: string;
  }
): Promise<unknown> {
  return request(`/api/trips/${tripId}/gpslocations`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(data),
  });
}
export type LiveBus = {
  hasRoute: boolean;
  routeName: string | null;
  hasActiveTrip: boolean;
  tripId: string | null;
  busNumber: string | null;
  driverName: string | null;
  latitude: number | null;
  longitude: number | null;
  speed: number | null;
  recordedAt: string | null;
};

export function getLiveBus(token: string): Promise<LiveBus> {
  return request<LiveBus>('/api/students/me/live', { headers: authHeaders(token) });
}
export type BusItem = {
  id: string;
  busNumber: string;
  capacity: number;
  status: string;
  routeName: string | null;
};

export type RouteItem = {
  id: string;
  routeName: string;
  startPoint: string;
  endPoint: string;
  isActive: boolean;
};

export type DriverItem = {
  id: string;
  fullName: string;
  email: string;
  licenseNumber: string;
  assignedBusNumber: string | null;
};

export type TripItem = {
  id: string;
  busNumber: string;
  driverName: string;
  routeName: string;
  startTime: string;
  endTime: string | null;
  status: string;
};

export function getBuses(token: string): Promise<BusItem[]> {
  return request<BusItem[]>('/api/Buses', { headers: authHeaders(token) });
}

export function getRoutes(token: string): Promise<RouteItem[]> {
  return request<RouteItem[]>('/api/Routes', { headers: authHeaders(token) });
}

export function getDrivers(token: string): Promise<DriverItem[]> {
  return request<DriverItem[]>('/api/Drivers', { headers: authHeaders(token) });
}

export function getTrips(token: string): Promise<TripItem[]> {
  return request<TripItem[]>('/api/Trips', { headers: authHeaders(token) });
}
export type ScanResult = {
  studentName: string;
  rollNumber: string;
  type: string;
  scannedAt: string;
  onBoard: number;
  capacity: number;
};

export function scanPass(
  token: string,
  tripId: string,
  passNumber: string,
  type: 'Boarding' | 'Alighting'
): Promise<ScanResult> {
  return request<ScanResult>(`/api/trips/${tripId}/passengers/scan`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ passNumber, type }),
  });
}
export type PassInfo = {
  id: string;
  passNumber: string;
  studentName: string;
  rollNumber: string;
  routeName: string;
  validFrom: string;
  validUntil: string;
  status: string;
};

export function getMyPass(token: string): Promise<PassInfo> {
  return request<PassInfo>('/api/Passes/me', { headers: authHeaders(token) });
}
export type StudentItem = {
  id: string;
  fullName: string;
  email: string;
  rollNumber: string;
  batch: string;
  department: string;
  semester: number;
  routeId: string | null;
  routeName: string | null;
};

export function getStudents(token: string): Promise<StudentItem[]> {
  return request<StudentItem[]>('/api/Students', { headers: authHeaders(token) });
}

export function updateStudent(
  token: string,
  id: string,
  body: { rollNumber: string; batch: string; department: string; semester: number; routeId: string | null }
): Promise<void> {
  return request<void>(`/api/Students/${id}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(body),
  });
}

export function updateDriver(
  token: string,
  id: string,
  body: { licenseNumber: string; assignedBusId: string | null }
): Promise<void> {
  return request<void>(`/api/Drivers/${id}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(body),
  });
}

export function issuePass(
  token: string,
  studentId: string,
  validFrom: string,
  validUntil: string
): Promise<PassInfo> {
  return request<PassInfo>('/api/Passes', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ studentId, validFrom, validUntil }),
  });
}
export function createBus(
  token: string,
  body: { busNumber: string; capacity: number; routeId: string | null }
): Promise<BusItem> {
  return request<BusItem>('/api/Buses', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ ...body, status: 'Active' }),
  });
}

export function createRoute(
  token: string,
  body: { routeName: string; startPoint: string; endPoint: string }
): Promise<RouteItem> {
  return request<RouteItem>('/api/Routes', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ ...body, isActive: true }),
  });
}
export type ComplaintItem = {
  id: string;
  studentName: string;
  rollNumber: string;
  type: string;
  description: string;
  status: string;
  createdAt: string;
};

export type EmergencyItem = {
  id: string;
  reportedByName: string;
  reportedByRole: string;
  type: string;
  description: string;
  latitude: number | null;
  longitude: number | null;
  status: string;
  busNumber: string | null;
  createdAt: string;
};

export function createComplaint(
  token: string,
  body: { type: string; description: string }
): Promise<ComplaintItem> {
  return request<ComplaintItem>('/api/Complaints', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(body),
  });
}

export function getMyComplaints(token: string): Promise<ComplaintItem[]> {
  return request<ComplaintItem[]>('/api/Complaints/me', { headers: authHeaders(token) });
}

export function getAllComplaints(token: string): Promise<ComplaintItem[]> {
  return request<ComplaintItem[]>('/api/Complaints', { headers: authHeaders(token) });
}

export function setComplaintStatus(token: string, id: string, status: string): Promise<void> {
  return request<void>(`/api/Complaints/${id}/status`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify({ status }),
  });
}

export function reportEmergency(
  token: string,
  body: { type: string; description: string; latitude?: number; longitude?: number }
): Promise<EmergencyItem> {
  return request<EmergencyItem>('/api/Emergency', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(body),
  });
}

export function getEmergencies(token: string): Promise<EmergencyItem[]> {
  return request<EmergencyItem[]>('/api/Emergency', { headers: authHeaders(token) });
}

export function setEmergencyStatus(token: string, id: string, status: string): Promise<void> {
  return request<void>(`/api/Emergency/${id}/status`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify({ status }),
  });
}
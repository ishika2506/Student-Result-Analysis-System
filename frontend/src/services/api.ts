import axios from 'axios';
import type { AuthUser, DepartmentOption, SemesterOption, StudentResult } from '../types';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function loginUser(
  email: string,
  password: string
): Promise<{ access_token: string; user: AuthUser }> {
  const { data } = await api.post<{ access_token: string; user: AuthUser }>(
    '/auth/login',
    { email, password }
  );
  return data;
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const { data } = await api.get<{
    user: { sub: number; email: string; fullName: string; role: AuthUser['role'] };
  }>('/auth/me');
  return {
    id: data.user.sub,
    email: data.user.email,
    fullName: data.user.fullName,
    role: data.user.role,
  };
}

export async function fetchMeta(): Promise<{
  departments: DepartmentOption[];
  semesters: SemesterOption[];
}> {
  const { data } = await api.get<{
    departments: DepartmentOption[];
    semesters: SemesterOption[];
  }>('/meta');
  return data;
}

export async function fetchStudents(
  semesterId = 1,
  deptId?: number
): Promise<StudentResult[]> {
  const { data } = await api.get<{ students: StudentResult[] }>('/students', {
    params: { semesterId, ...(deptId ? { deptId } : {}) },
  });
  return data.students;
}

export async function uploadBulkResults(
  students: StudentResult[],
  semesterId = 1,
  deptId = 1,
  fileName = 'upload.csv'
): Promise<StudentResult[]> {
  const { data } = await api.post<{ students: StudentResult[] }>('/students/bulk', {
    students,
    semesterId,
    deptId,
    fileName,
  });
  return data.students;
}

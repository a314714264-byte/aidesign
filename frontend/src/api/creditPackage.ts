import apiClient from './client';

export interface CreditPackage {
  id: string;
  name: string;
  credits: number;
  price: number;
  price_unit: string;
}

export interface CreditPackageAdmin extends CreditPackage {
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export async function getCreditPackages(): Promise<CreditPackage[]> {
  const res = await apiClient.get('/credit-packages');
  return res.data;
}

export async function getAdminCreditPackages(): Promise<CreditPackageAdmin[]> {
  const res = await apiClient.get('/admin/credit-packages');
  return res.data;
}

export async function createCreditPackage(data: Partial<CreditPackageAdmin>): Promise<CreditPackageAdmin> {
  const res = await apiClient.post('/admin/credit-packages', data);
  return res.data;
}

export async function updateCreditPackage(id: string, data: Partial<CreditPackageAdmin>): Promise<CreditPackageAdmin> {
  const res = await apiClient.put(`/admin/credit-packages/${id}`, data);
  return res.data;
}

export async function deleteCreditPackage(id: string): Promise<void> {
  await apiClient.delete(`/admin/credit-packages/${id}`);
}

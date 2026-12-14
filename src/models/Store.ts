export interface Store {

  id: string;
  nome: string;
  cidade: string;
  uf: string;
  bairro?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  cep?: string;
  tel?: string;
  latitude?: number;
  longitude?: number;
  geo_confidence?: number;
  geo_address?: string;
  geo_source?: string;
  geo_retrievedAt?: string;
}

export interface StoreResult {
  id: string;
  store: Store;
  distanceKm?: number;
}

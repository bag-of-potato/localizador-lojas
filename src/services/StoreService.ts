import type { Store, StoreResult } from '../models/Store';

export class StoreService {
  private data: Store[] = [];
  private temporaryCoordinates: Record<string, { latitude: number; longitude: number }> = {};
  private static readonly TEMPORARY_COORDINATES_MAX_AGE_MS = 29 * 24 * 60 * 60 * 1000;

  async load(): Promise<void> {
    const response = await fetch(`${import.meta.env.BASE_URL}lojas.json`);
    if (!response.ok) throw new Error(`Não foi possível carregar lojas.json (${response.status}).`);
    const payload: unknown = await response.json();
    if (!Array.isArray(payload)) {
      throw new Error('O arquivo de lojas possui um formato inválido.');
    }
    this.data = payload as Store[];

    // Arquivo opcional de coordenadas temporárias. Nunca substitui coordenadas
    // cadastradas diretamente em lojas.json.
    try {
      const temporaryResponse = await fetch(
        `${import.meta.env.BASE_URL}coordenadas-temporarias.json`,
        { cache: 'no-store' }
      );
      if (!temporaryResponse.ok) return;

      const temporaryPayload: unknown = await temporaryResponse.json();
      if (!temporaryPayload || typeof temporaryPayload !== 'object') return;

      const entries = (temporaryPayload as { coordinates?: unknown }).coordinates;
      if (!entries || typeof entries !== 'object') return;

      const coordinates: Record<string, { latitude: number; longitude: number }> = {};
      for (const [id, value] of Object.entries(entries)) {
        if (!value || typeof value !== 'object') continue;
        const { latitude, longitude, retrievedAt } = value as {
          latitude?: unknown;
          longitude?: unknown;
          retrievedAt?: unknown;
        };
        if (typeof latitude !== 'number' || typeof longitude !== 'number') continue;
        if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) continue;
        if (typeof retrievedAt !== 'string') continue;
        const age = Date.now() - Date.parse(retrievedAt);
        if (!Number.isFinite(age) || age < 0 || age >= StoreService.TEMPORARY_COORDINATES_MAX_AGE_MS) continue;
        coordinates[id] = { latitude, longitude };
      }
      this.temporaryCoordinates = coordinates;
    } catch (error) {
      console.warn('Não foi possível carregar coordenadas temporárias:', error);
    }
  }

  getStates(): string[] {
    return [...new Set(this.data.map(store => store.uf))]
      .sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }

  getCities(state = ''): string[] {
    const stateStores = state
      ? this.data.filter(store => store.uf === state)
      : this.data;

    return [...new Set(stateStores.map(store => `${store.cidade}, ${store.uf}`))]
      .sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }

  search(state: string, city: string, query: string): StoreResult[] {
    const cityStores = this.filterStores(state, city);

    const term = query.trim();
    if (!term) return [];

    if (/^\d+$/.test(term)) {
      return cityStores
        .filter(store => {
          const branchNumbers: string[] = store.nome.match(/\d+/g) ?? [];
          return store.id === term || branchNumbers.includes(term);
        })
        .map(store => ({ id: store.id, store }));
    }

    const normalizedQuery = this.normalize(term);

    return cityStores
      .filter(store => {
        const address = [
          store.logradouro,
          store.numero,
          store.complemento,
          store.bairro,
          store.cidade,
          store.uf,
          store.cep
        ]
          .filter(Boolean)
          .join(' ');

        return (
          this.normalize(store.nome).includes(normalizedQuery) ||
          this.normalize(address).includes(normalizedQuery)
        );
      })
      .map(store => ({ id: store.id, store }));
  }

  all(state: string, city: string): StoreResult[] {
    return this.filterStores(state, city).map(store => ({ id: store.id, store }));
  }

  allWithTemporaryCoordinates(state: string, city: string): StoreResult[] {
    return this.filterStores(state, city).map(store => {
      const hasPermanentCoordinates =
        Number.isFinite(store.latitude) && Number.isFinite(store.longitude);
      const temporary = hasPermanentCoordinates
        ? undefined
        : this.temporaryCoordinates[store.id];

      return {
        id: store.id,
        store: temporary ? { ...store, ...temporary } : store
      };
    });
  }

  private filterStores(state: string, city: string): Store[] {
    return this.data.filter(store =>
      (!state || store.uf === state) &&
      (!city || `${store.cidade}, ${store.uf}` === city)
    );
  }

  private normalize(value: string): string {
    return value.normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('pt-BR')
      .replace(/[^a-z0-9]/g, '');
  }
}

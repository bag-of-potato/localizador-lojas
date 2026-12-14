import type { StoreResult } from '../models/Store';

const EARTH_RADIUS_KM = 6371;

export class GeolocationService {
  getPosition(): Promise<GeolocationPosition> {
    if (!window.isSecureContext) {
      return Promise.reject(new Error(
        'A localização exige uma conexão segura. Abra o app em HTTPS ou em localhost.'
      ));
    }

    if (!('geolocation' in navigator)) {
      return Promise.reject(new Error('Este navegador não oferece suporte à localização.'));
    }

    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, (error) => {
        const messages: Record<number, string> = {
          1: 'Permissão de localização negada. Você ainda pode pesquisar pelo ID ou endereço.',
          2: 'O navegador não conseguiu determinar sua posição. Confira se a localização está ativada no dispositivo e permitida para o navegador, depois tente novamente.',
          3: 'A solicitação de localização expirou. Tente novamente.'
        };
        reject(new Error(messages[error.code] ?? 'Falha ao obter localização.'));
      }, { enableHighAccuracy: false, maximumAge: 5 * 60 * 1000, timeout: 10000 });
    });
  }

  nearest(stores: StoreResult[], latitude: number, longitude: number): StoreResult[] {
    return stores
      .filter(({ store }) =>
        Number.isFinite(store.latitude) && Number.isFinite(store.longitude)
      )
      .map(result => ({
        ...result,
        distanceKm: this.distance(
          latitude,
          longitude,
          result.store.latitude!,
          result.store.longitude!
        )
      }))
      .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
  }

  private distance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const toRadians = (degrees: number) => degrees * Math.PI / 180;
    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
    return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
}

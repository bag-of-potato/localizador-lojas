import '@vaadin/button';
import '@vaadin/combo-box';
import '@vaadin/icon';
import '@vaadin/icons';
import '@vaadin/select';
import '@vaadin/text-field';
import './styles/main.css';

import { CacheService } from './services/CacheService';
import { GeolocationService } from './services/GeolocationService';
import { StoreService } from './services/StoreService';
import type { Store, StoreResult } from './models/Store';
import { FORMSPREE_FORM_ID } from './config';

type VaadinTextField = HTMLElement & { value: string };
type VaadinSelect = HTMLElement & {
  value: string;
  items: Array<{ label: string; value: string }>;
};
type VaadinComboBox = HTMLElement & {
  value: string;
  items: Array<{ label: string; value: string }>;
};

const stores = new StoreService();
const geolocation = new GeolocationService();
const cache = new CacheService();

const stateSelect = document.querySelector<VaadinSelect>('#state-select')!;
const citySelect = document.querySelector<VaadinComboBox>('#city-select')!;
const queryField = document.querySelector<VaadinTextField>('#store-query')!;
const status = document.querySelector<HTMLElement>('#status')!;
const results = document.querySelector<HTMLElement>('#results')!;
const searchButton = document.querySelector<HTMLElement>('#search-button')!;
const nearbyButton = document.querySelector<HTMLElement>('#nearby-button')!;
const themeToggle = document.querySelector<HTMLButtonElement>('#theme-toggle')!;
const themeIcon = document.querySelector<HTMLElement>('#theme-icon')!;
const feedbackForm = document.querySelector<HTMLFormElement>('#feedback-form')!;
const feedbackHint = document.querySelector<HTMLElement>('#feedback-hint')!;
const feedbackStatus = document.querySelector<HTMLElement>('#feedback-status')!;
const feedbackSubmit = document.querySelector<HTMLButtonElement>('#feedback-submit')!;

function setStatus(message: string, kind: 'info' | 'error' | 'success' = 'info'): void {
  status.textContent = message;
  status.dataset.kind = kind;
}

function applyTheme(preference: 'light' | 'dark' | 'system'): void {
  const resolved = preference === 'system'
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : preference;
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.colorScheme = resolved;
  themeIcon.textContent = resolved === 'dark' ? '☀' : '☾';
  themeToggle.setAttribute('aria-label', `Tema atual: ${resolved}. Alternar tema`);
}

function toggleTheme(): void {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  cache.setTheme(next);
  applyTheme(next);
}

function formatAddress(store: Store): string {
  const parts = [
    store.logradouro,
    store.numero ? `nº ${store.numero}` : undefined,
    store.complemento,
    store.bairro,
    store.cidade,
    store.uf,
    store.cep
  ].filter(Boolean);

  return parts.join(', ') || 'Endereço não informado';
}

function createIcon(name: string): HTMLElement {
  const icon = document.createElement('vaadin-icon');
  icon.setAttribute('icon', `vaadin:${name}`);
  icon.setAttribute('aria-hidden', 'true');
  return icon;
}

function makeContactRow(iconName: string, value: string, copyValue: string): HTMLElement {
  const row = document.createElement('div');
  row.className = 'contact-row';

  const detail = document.createElement('div');
  detail.className = 'contact-detail';
  detail.append(createIcon(iconName));

  const text = document.createElement('p');
  text.className = 'contact-text';
  text.textContent = value;
  detail.append(text);

  const copy = makeAction('Copiar', () => copyText(copyValue));
  copy.className = 'copy-button';
  copy.disabled = !copyValue;

  row.append(detail, copy);
  return row;
}

function createResultCard(result: StoreResult): HTMLElement {
  const { id, store, distanceKm } = result;
  const fullAddress = formatAddress(store);
  const card = document.createElement('article');
  card.className = 'store-card';

  const heading = document.createElement('div');
  heading.className = 'store-heading';

  const identity = document.createElement('div');
  const idText = document.createElement('p');
  idText.className = 'store-id';
  idText.textContent = `ID ${id}`;
  const name = document.createElement('h2');
  name.className = 'store-name';
  name.textContent = store.nome || 'Nome não informado';
  identity.append(idText, name);

  if (distanceKm !== undefined) {
    const distance = document.createElement('span');
    distance.className = 'distance-chip';
    distance.textContent = `${distanceKm.toFixed(1)} km`;
    heading.append(identity, distance);
  } else {
    heading.append(identity);
  }

  const content = document.createElement('div');
  content.className = 'store-card-content';

  const contactRows = document.createElement('div');
  contactRows.className = 'contact-rows';
  contactRows.append(
    makeContactRow('map-marker', fullAddress, fullAddress === 'Endereço não informado' ? '' : fullAddress),
    makeContactRow('phone', store.tel || 'Telefone não informado', store.tel || '')
  );

  const actions = document.createElement('div');
  actions.className = 'card-actions';
  const maps = makeLink(
    'Abrir no Google Maps',
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`,
    'map-marker',
    'google-maps'
  );
  const waze = makeLink(
    'Abrir no Waze',
    `https://waze.com/ul?q=${encodeURIComponent(fullAddress)}&navigate=yes`,
    'car',
    'waze-link'
  );

  actions.append(maps, waze);
  content.append(heading, contactRows, actions);
  card.append(content);
  return card;
}

function makeAction(label: string, action: () => Promise<void>): HTMLButtonElement {
  const button = document.createElement('button');
  button.className = 'text-action';
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', () => {
    void action().then(() => {
      button.textContent = 'Copiado!';
      window.setTimeout(() => button.textContent = label, 1400);
    }).catch(() => setStatus('Não foi possível copiar. Verifique a permissão do navegador.', 'error'));
  });
  return button;
}

function makeLink(label: string, href: string, iconName: string, variant: string): HTMLAnchorElement {
  const link = document.createElement('a');
  link.className = `map-button ${variant}`;
  link.append(createIcon(iconName), document.createTextNode(label));
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

async function copyText(value: string): Promise<void> {
  if (!value) throw new Error('Nada para copiar.');
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const temporary = document.createElement('textarea');
  temporary.value = value;
  temporary.style.position = 'fixed';
  temporary.style.opacity = '0';
  document.body.append(temporary);
  temporary.select();
  const copied = document.execCommand('copy');
  temporary.remove();
  if (!copied) throw new Error('Falha ao copiar.');
}

function showResults(items: StoreResult[]): void {
  results.replaceChildren();
  if (items.length === 0) {
    setStatus('Nenhuma loja encontrada. Confira a cidade e os termos da pesquisa.', 'error');
    return;
  }

  const summary = document.createElement('p');
  summary.className = 'results-summary';
  summary.textContent = `${items.length} ${items.length === 1 ? 'loja encontrada' : 'lojas encontradas'}`;
  results.append(summary, ...items.map(createResultCard));
  setStatus('Pesquisa concluída.', 'success');
}

function search(): void {
  const query = queryField.value.trim();
  if (!query) {
    setStatus('Digite um ID, bairro ou endereço para pesquisar.', 'error');
    queryField.focus();
    return;
  }
  showResults(stores.search(stateSelect.value, citySelect.value, query));
}

async function findNearest(): Promise<void> {
  nearbyButton.setAttribute('disabled', '');
  setStatus('Obtendo sua localização…');
  try {
    const position = await geolocation.getPosition();
    const nearest = geolocation.nearest(
      stores.allWithTemporaryCoordinates(stateSelect.value, citySelect.value),
      position.coords.latitude,
      position.coords.longitude
    );
    if (nearest.length === 0) {
      setStatus('Não há lojas com coordenadas cadastradas nos filtros selecionados.', 'error');
      return;
    }
    showResults(nearest.slice(0, 5));
  } catch (error) {
    setStatus(error instanceof Error ? error.message : 'Não foi possível obter sua localização.', 'error');
  } finally {
    nearbyButton.removeAttribute('disabled');
  }
}

async function submitFeedback(event: SubmitEvent): Promise<void> {
  event.preventDefault();

  const formData = new FormData(feedbackForm);
  if (formData.get('_gotcha')) return;

  if (!/^[a-zA-Z0-9]+$/.test(FORMSPREE_FORM_ID)) {
    feedbackStatus.textContent = 'O formulário ainda não foi conectado ao Formspree.';
    feedbackStatus.dataset.kind = 'error';
    return;
  }

  feedbackSubmit.disabled = true;
  feedbackStatus.textContent = 'Enviando feedback…';
  feedbackStatus.dataset.kind = 'info';
  formData.set('pagina', window.location.href);

  try {
    const response = await fetch(`https://formspree.io/f/${FORMSPREE_FORM_ID}`, {
      method: 'POST',
      body: formData,
      headers: { Accept: 'application/json' }
    });

    if (!response.ok) {
      throw new Error('O serviço não aceitou o envio. Tente novamente mais tarde.');
    }

    feedbackForm.reset();
    feedbackStatus.textContent = 'Obrigado! Seu feedback foi enviado.';
    feedbackStatus.dataset.kind = 'success';
  } catch (error) {
    feedbackStatus.textContent = error instanceof Error
      ? error.message
      : 'Não foi possível enviar. Confira sua conexão e tente novamente.';
    feedbackStatus.dataset.kind = 'error';
  } finally {
    feedbackSubmit.disabled = false;
  }
}

async function initialize(): Promise<void> {
  applyTheme(cache.getTheme());
  themeToggle.addEventListener('click', toggleTheme);
  searchButton.addEventListener('click', search);
  nearbyButton.addEventListener('click', () => void findNearest());
  feedbackForm.addEventListener('submit', event => void submitFeedback(event));
  feedbackHint.textContent = FORMSPREE_FORM_ID
    ? 'O envio é processado pelo Formspree. Não inclua dados pessoais sensíveis.'
    : 'O formulário será ativado depois que configurarmos o ID do Formspree. Não inclua dados pessoais sensíveis.';
  queryField.addEventListener('keydown', (event: Event) => {
    if ((event as KeyboardEvent).key === 'Enter') search();
  });

  try {
    await stores.load();
    const states = stores.getStates();
    stateSelect.items = [
      { label: 'Todos os estados', value: '' },
      ...states.map(state => ({ label: state, value: state }))
    ];
    stateSelect.value = '';

    const updateCities = () => {
      const cities = stores.getCities(stateSelect.value);
      citySelect.items = [
        { label: 'Todas as cidades', value: '' },
        ...cities.map(city => ({ label: city, value: city }))
      ];
      citySelect.value = '';
    };

    stateSelect.addEventListener('value-changed', updateCities);
    updateCities();

    setStatus(`${stores.all('', '').length} lojas carregadas em ${states.length} estados.`, 'success');

  } catch (error) {
    setStatus(error instanceof Error ? error.message : 'Falha ao carregar lojas.', 'error');
  }

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}SW.js`, {
      scope: import.meta.env.BASE_URL
    }).catch(error => console.error('Falha ao registrar Service Worker:', error));
  }
}

void initialize();

const dateFormatter = new Intl.DateTimeFormat('es-EC', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const dateTimeFormatter = new Intl.DateTimeFormat('es-EC', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function toDate(value: string): Date | null {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value?: string | null): string {
  if (!value) {
    return 'Sin fecha';
  }

  const date = toDate(value);
  return date ? dateFormatter.format(date) : 'Sin fecha';
}

export function formatDateTime(value?: string | null): string {
  if (!value) {
    return 'Sin fecha';
  }

  const date = toDate(value);
  return date ? dateTimeFormatter.format(date) : 'Sin fecha';
}

export function formatRelativeDate(value?: string | null): string {
  if (!value) {
    return 'Sin fecha';
  }

  const date = toDate(value);
  if (!date) {
    return 'Sin fecha';
  }

  const diffMs = Date.now() - date.getTime();
  if (diffMs < 0) {
    return formatDate(value);
  }

  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) {
    return 'Hace un momento';
  }

  if (minutes < 60) {
    return `Hace ${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `Hace ${hours} h`;
  }

  const days = Math.floor(hours / 24);
  if (days === 1) {
    return 'Ayer';
  }

  if (days < 7) {
    return `Hace ${days} días`;
  }

  return formatDate(value);
}

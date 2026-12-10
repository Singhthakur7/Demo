export function formatReadableDate(dateStr?: string): string {
  if (!dateStr) return '';
  const trimmed = dateStr.trim();
  const parsed = new Date(trimmed);
  if (isNaN(parsed.getTime())) {
    return trimmed;
  }
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatYearOnly(dateStr?: string): string {
  if (!dateStr) return '';
  const trimmed = dateStr.trim();
  const parsed = new Date(trimmed);
  if (isNaN(parsed.getTime())) {
    const match = trimmed.match(/\b(19\d\d|20\d\d)\b/);
    return match ? match[1] : trimmed;
  }
  return String(parsed.getFullYear());
}

export function isTodayDate(dateStr?: string): boolean {
  if (!dateStr) return false;
  const today = new Date();
  const parsed = new Date(dateStr);
  if (isNaN(parsed.getTime())) {
    const todayIso = today.toISOString().slice(0, 10);
    return dateStr.includes(todayIso);
  }
  return (
    parsed.getFullYear() === today.getFullYear() &&
    parsed.getMonth() === today.getMonth() &&
    parsed.getDate() === today.getDate()
  );
}

export function calculateAge(birthDate?: string, passingDate?: string): string {
  if (!birthDate) return '';
  const b = new Date(birthDate);
  const d = passingDate ? new Date(passingDate) : new Date();
  if (isNaN(b.getTime()) || isNaN(d.getTime())) return '';
  let age = d.getFullYear() - b.getFullYear();
  const m = d.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && d.getDate() < b.getDate())) {
    age--;
  }
  return age >= 0 && age < 130 ? String(age) : '';
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 900;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = () => resolve(reader.result as string);
      img.src = reader.result as string;
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

export function buildMemorialShareUrl(slug: string, inviteCode?: string, isPrivate?: boolean): string {
  const baseUrl = window.location.origin;
  const path = `/memorial/${slug}`;
  if (isPrivate && inviteCode) {
    return `${baseUrl}${path}?invite=${encodeURIComponent(inviteCode)}`;
  }
  return `${baseUrl}${path}`;
}

export function buildWhatsAppShareText(params: {
  fullName: string;
  birthDate?: string;
  passingDate?: string;
  age?: string;
  place?: string;
  funeralDate?: string;
  funeralTime?: string;
  funeralVenue?: string;
  url: string;
  headerTitle?: string;
}): string {
  const lines: string[] = [];
  lines.push(`*${params.headerTitle || 'In Loving Memory Of'}*`);
  lines.push(`*${params.fullName}*`);
  const bDate = formatReadableDate(params.birthDate);
  const pDate = formatReadableDate(params.passingDate);
  if (bDate || pDate) {
    lines.push(`${bDate || ''} – ${pDate || ''}${params.age ? ` (Age ${params.age})` : ''}`);
  }
  if (params.place) {
    lines.push(`Place: ${params.place}`);
  }
  if (params.funeralDate || params.funeralVenue) {
    lines.push('');
    lines.push(`*Funeral Service Details:*`);
    if (params.funeralDate) {
      lines.push(
        `Date & Time: ${formatReadableDate(params.funeralDate)}${params.funeralTime ? ` at ${params.funeralTime}` : ''}`
      );
    }
    if (params.funeralVenue) {
      lines.push(`Venue: ${params.funeralVenue}`);
    }
  }
  lines.push('');
  lines.push(`View Online Memorial & Offer Tributes:`);
  lines.push(params.url);
  return lines.join('\n');
}

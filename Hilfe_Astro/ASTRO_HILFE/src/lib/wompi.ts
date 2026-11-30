import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const E = import.meta.env;

// Acepta varios nombres posibles de variable para no fallar
export const PUBLIC_KEY: string =
    E.WOMPI_PUBLIC_KEY ||
    E.PUBLIC_WOMPI_PUBLIC_KEY ||
    E.PUBLIC_KEY ||
    '';

const INTEGRITY_KEY: string =
    E.WOMPI_INTEGRITY_SECRET ||
    E.WOMPI_INTEGRITY_KEY ||
    E.INTEGRITY_SECRET ||
    '';

const EVENTS_KEY: string =
    E.WOMPI_EVENTS_SECRET ||
    E.WOMPI_EVENTS_KEY ||
    E.EVENTS_SECRET ||
    '';

const WOMPI_API: string =
    E.WOMPI_API_URL ??
    (String(PUBLIC_KEY).startsWith('pub_prod')
        ? 'https://production.wompi.co/v1'
        : 'https://sandbox.wompi.co/v1');

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

export interface WompiTransaction {
    id: string;
    status: 'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';
    amount_in_cents: number;
    reference: string;
    payment_method_type: string;
}

export function firmaIntegridad(referencia: string, montoCentavos: number, moneda = 'COP'): string {
    if (!INTEGRITY_KEY) {
        throw new Error('WOMPI_INTEGRITY_SECRET no está definida en el .env');
    }
    return sha256(`${referencia}${montoCentavos}${moneda}${INTEGRITY_KEY}`);
}

export function verificarFirmaEvento(evento: any): boolean {
    try {
        const props: string[] = evento?.signature?.properties;
        const recibido: string = evento?.signature?.checksum;
        if (!Array.isArray(props) || !recibido || evento.timestamp == null) return false;
        if (!EVENTS_KEY) return false;

        const valores = props
            .map((p) => p.split('.').reduce((o: any, k) => o?.[k], evento.data))
            .join('');
        const esperado = sha256(`${valores}${evento.timestamp}${EVENTS_KEY}`);

        const a = Buffer.from(esperado.toLowerCase());
        const b = Buffer.from(String(recibido).toLowerCase());
        return a.length === b.length && timingSafeEqual(a, b);
    } catch {
        return false;
    }
}

export async function consultarTransaccion(transaccionId: string): Promise<WompiTransaction | null> {
    try {
        const res = await fetch(`${WOMPI_API}/transactions/${encodeURIComponent(transaccionId)}`);
        if (!res.ok) return null;
        const json = await res.json();
        return json.data as WompiTransaction;
    } catch {
        return null;
    }
}

export function generarReferencia(tipo: 'RECARGA' | 'RETIRO', userId: number): string {
    return `HILFE-${tipo}-${userId}-${Date.now()}-${randomBytes(4).toString('hex')}`;
}

export function construirParametrosPago(opts: {
    montoCOP: number;
    referencia: string;
    email?: string;
    nombre?: string;
    urlRedireccion?: string;
}): Record<string, string> {
    if (!PUBLIC_KEY) {
        throw new Error('WOMPI_PUBLIC_KEY no está definida en el .env');
    }

    const montoCentavos = Math.round(opts.montoCOP * 100);

    return {
        'public-key': PUBLIC_KEY,
        currency: 'COP',
        'amount-in-cents': String(montoCentavos),
        reference: opts.referencia,
        'signature:integrity': firmaIntegridad(opts.referencia, montoCentavos),
        ...(opts.urlRedireccion ? { 'redirect-url': opts.urlRedireccion } : {}),
        ...(opts.email ? { 'customer-data:email': opts.email } : {}),
        ...(opts.nombre ? { 'customer-data:full-name': opts.nombre } : {}),
    };
}

export function urlCheckout(params: Record<string, string>): string {
    return `https://checkout.wompi.co/p/?${new URLSearchParams(params).toString()}`;
}
// This file is a part of Statrix
// Coding : Priyanshu Dey [@irisXDR]

const API_BASE = window.location.origin;


function withCacheBust(endpoint) {
    try {
        const url = new URL(endpoint, window.location.origin);
        url.searchParams.set('_', Date.now().toString());
        return url.toString();
    } catch (e) {
        return endpoint;
    }
}

function fetchNoCache(endpoint, options = {}) {
    return fetch(withCacheBust(endpoint), { ...options, cache: 'no-store' });
}

async function loadConfig() {
    try {
        const response = await fetch('/api/public/config');
        if (response.ok) {
            const config = await response.json();
            if (config.logo_url) {
                const logoImg = document.querySelector('.logo-header img');
                if (logoImg) {
                    logoImg.src = config.logo_url;
                }
            }
            if (config.status_page_title) {
                document.title = config.status_page_title;
                const pageTitleEl = document.getElementById('page-title');
                if (pageTitleEl) {
                    pageTitleEl.textContent = config.status_page_title;
                }
            }
        }
    } catch (e) {
        console.error('Failed to load config:', e);
    }
}


function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatUptimePercent(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return null;
    if (numeric >= 100) return '100%';
    return `${numeric.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}%`;
}

function normalizeBool(value) {
    if (value === true || value === false) return value;
    if (value === 1 || value === 0) return value === 1;
    if (typeof value === 'string') {
        const v = value.trim().toLowerCase();
        if (['true', '1', 'yes', 'y', 't'].includes(v)) return true;
        if (['false', '0', 'no', 'n', 'f', ''].includes(v)) return false;
    }
    return Boolean(value);
}


function simplifyOsName(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';

    const lower = raw.toLowerCase();

    if (lower.includes('windows 11')) return 'Windows 11';
    if (lower.includes('windows 10')) return 'Windows 10';
    if (lower.includes('windows server 2025')) return 'Windows Server 2025';
    if (lower.includes('windows server 2022')) return 'Windows Server 2022';
    if (lower.includes('windows server 2019')) return 'Windows Server 2019';
    if (lower.includes('windows server 2016')) return 'Windows Server 2016';
    if (lower.includes('windows server')) return 'Windows Server';
    if (lower.includes('windows')) return 'Windows';
    if (lower.includes('ubuntu')) return 'Ubuntu';
    if (lower.includes('debian')) return 'Debian';
    if (lower.includes('rocky')) return 'Rocky Linux';
    if (lower.includes('almalinux')) return 'AlmaLinux';
    if (lower.includes('centos')) return 'CentOS';
    if (lower.includes('red hat') || lower.includes('rhel')) return 'RHEL';
    if (lower.includes('amazon linux') || lower.includes('amzn')) return 'Amazon Linux';
    if (lower.includes('fedora')) return 'Fedora';
    if (lower.includes('opensuse')) return 'openSUSE';
    if (lower.includes('suse')) return 'SUSE Linux';
    if (lower.includes('linux mint')) return 'Linux Mint';
    if (lower.includes('kali')) return 'Kali Linux';
    if (lower.includes('arch')) return 'Arch Linux';
    if (lower.includes('alpine')) return 'Alpine Linux';
    if (lower.includes('gentoo')) return 'Gentoo';
    if (lower.includes('darwin') || lower.includes('mac os') || lower.includes('macos')) return 'macOS';

    const cleaned = raw
        .replace(/\(.*?\)/g, ' ')
        .replace(/gnu\/linux/ig, '')
        .replace(/\s+/g, ' ')
        .trim();
    if (!cleaned) return raw;
    const primary = cleaned.split(/[,:;/]/)[0].trim();
    return primary || cleaned;
}


function getMonitorTypeLabel(type, heartbeatType = '', compact = false) {
    const hbType = (heartbeatType || '').toLowerCase();
    if (type === 'heartbeat') {
        if (hbType === 'server_agent') {
            return compact ? 'Server Agent' : 'Heartbeat (Server Agent)';
        }
        return compact ? 'Heartbeat' : 'Heartbeat (Cronjob)';
    }
    if (type === 'uptime') {
        return compact ? 'Website' : 'Website Monitor';
    }
    return type;
}


function toTimestampMs(dateStr) {
    if (dateStr instanceof Date) {
        const ms = dateStr.getTime();
        return Number.isFinite(ms) ? ms : null;
    }
    if (typeof dateStr === 'number') {
        return Number.isFinite(dateStr) ? dateStr : null;
    }
    if (!dateStr) return null;
    let utcStr = String(dateStr).trim();
    if (!utcStr) return null;
    if (!/[zZ]$/.test(utcStr) && !/[+-]\d{2}:?\d{2}$/.test(utcStr) && /^\d{4}-\d{2}-\d{2}T/.test(utcStr)) {
        utcStr += 'Z';
    }
    const date = new Date(utcStr);
    const ms = date.getTime();
    return Number.isFinite(ms) ? ms : null;
}

function pluralize(value, unit) {
    return `${value} ${unit}${value === 1 ? '' : 's'}`;
}

function formatDurationFromMs(diffMs) {
    if (!Number.isFinite(diffMs) || diffMs < 0) return '--';
    const totalMinutes = Math.floor(diffMs / (1000 * 60));
    if (totalMinutes < 1) return '<1m';

    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;

    if (days > 0) return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
    if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
    return `${minutes}m`;
}

function formatDuration(dateStr) {
    const ts = toTimestampMs(dateStr);
    if (!Number.isFinite(ts) || ts <= 0) return 'for an unknown duration';
    const diff = Math.max(0, Date.now() - ts);

    const totalMinutes = Math.floor(diff / (60 * 1000));
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;

    if (days > 0) {
        const parts = [pluralize(days, 'day')];
        if (hours > 0 && days < 14) parts.push(pluralize(hours, 'hour'));
        return `for ${parts.join(' ')}`;
    }
    if (hours > 0) {
        const parts = [pluralize(hours, 'hour')];
        if (minutes > 0 && hours < 12) parts.push(pluralize(minutes, 'minute'));
        return `for ${parts.join(' ')}`;
    }
    if (minutes > 0) return `for ${pluralize(minutes, 'minute')}`;
    return 'for less than a minute';
}

function getDaySuffix(day) {
    if (day >= 11 && day <= 13) return 'th';
    switch (day % 10) {
        case 1: return 'st';
        case 2: return 'nd';
        case 3: return 'rd';
        default: return 'th';
    }
}

function formatDate(dateStr) {
    const ts = toTimestampMs(dateStr);
    if (!Number.isFinite(ts) || ts <= 0) return '--';
    const date = new Date(ts);
    const day = date.getUTCDate();
    const suffix = getDaySuffix(day);
    const month = date.toLocaleString('en-US', { month: 'long', timeZone: 'UTC' });
    const year = date.getUTCFullYear();
    return `${day}${suffix} of ${month} ${year}`;
}

function formatTimeAgo(dateStr) {
    const ts = toTimestampMs(dateStr);
    if (!Number.isFinite(ts) || ts <= 0) return '--';
    const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));

    if (diff < 5) return 'just now';
    if (diff < 60) return `${diff} sec ago`;
    const minutes = Math.floor(diff / 60);
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
    const days = Math.floor(hours / 24);
    return days === 1 ? '1 day ago' : `${days} days ago`;
}

function formatIncidentTimestamp(value) {
    if (!value) return '--';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '--';
    return date.toLocaleString();
}

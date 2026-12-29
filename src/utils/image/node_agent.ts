import { lookup } from 'dns';
import { Agent as HttpAgent } from 'http';
import { Agent as HttpsAgent } from 'https';
import { BlockList, isIP, isIPv4 } from 'net';

// Image links can come from survey responses. A respondent must not be able to make the server
// request its own network, so only public addresses are requested unless the application allows a host.

const NAT64_PREFIX = '64:ff9b::';

const internalAddresses = new BlockList();
const publicIPv6Addresses = new BlockList();

([
    ['0.0.0.0', 8],
    ['10.0.0.0', 8],
    ['100.64.0.0', 10], // carrier-grade NAT, Alibaba Cloud metadata
    ['127.0.0.0', 8],
    ['168.63.129.16', 32], // Azure platform services
    ['169.254.0.0', 16], // link-local, cloud metadata
    ['172.16.0.0', 12],
    ['192.0.0.0', 24],
    ['192.168.0.0', 16],
    ['198.18.0.0', 15],
    ['224.0.0.0', 4],
    ['240.0.0.0', 4],
] as Array<[string, number]>).forEach(([address, prefix]) => {
    internalAddresses.addSubnet(address, prefix, 'ipv4');
    internalAddresses.addSubnet(NAT64_PREFIX + address, 96 + prefix, 'ipv6');
});
internalAddresses.addSubnet('2001::', 32, 'ipv6'); // Teredo
internalAddresses.addSubnet('2002::', 16, 'ipv6'); // 6to4

publicIPv6Addresses.addSubnet('2000::', 3, 'ipv6');
publicIPv6Addresses.addSubnet(NAT64_PREFIX, 96, 'ipv6');

export function isPublicAddress(address: string): boolean {
    if(isIPv4(address)) return !internalAddresses.check(address, 'ipv4');
    const ipv6 = address.split('%')[0]; // without a zone id
    return publicIPv6Addresses.check(ipv6, 'ipv6') && !internalAddresses.check(ipv6, 'ipv6');
}

function createBlockedError(host: string): Error {
    const message = `The image was not loaded because "${host}" is an internal address. To allow it, add the host to the allowedImageHosts option.`;
    // eslint-disable-next-line no-console
    console.warn(`survey-pdf: ${message}`);
    return new Error(message);
}

// Replaces dns.lookup for a connection. The connection uses the address checked here,
// so a host name cannot resolve to a different address after the check.
export function lookupPublicAddress(hostname: string, options: any, callback: (...args: any[]) => void): void {
    lookup(hostname, options, (error: Error, address: any, family: number) => {
        if(error) {
            callback(error);
            return;
        }
        const addresses: Array<string> = Array.isArray(address) ? address.map(item => item.address) : [address];
        if(!addresses.every(isPublicAddress)) {
            callback(createBlockedError(hostname));
        } else if(Array.isArray(address)) {
            callback(null, address);
        } else {
            callback(null, address, family);
        }
    });
}

function isAllowedHost(hostname: string, port: string, allowedHosts: Array<string>): boolean {
    const hosts = isIP(hostname) === 6 ? [hostname, `[${hostname}]`] : [hostname];
    return allowedHosts.some(item => {
        const allowedHost = item.toLowerCase();
        return hosts.some(host => allowedHost === host || allowedHost === `${host}:${port}`);
    });
}

// node-fetch calls the returned function for the initial request and for every redirect
export function createAgentSelector(allowedHosts: Array<string> = []) {
    return (url: { protocol?: string, hostname?: string, port?: string }): HttpAgent | HttpsAgent | undefined => {
        const isHttps = url.protocol === 'https:';
        const hostname = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
        if(isAllowedHost(hostname, url.port || (isHttps ? '443' : '80'), allowedHosts)) return undefined;
        // Node.js does not call lookup for IP addresses
        if(isIP(hostname) && !isPublicAddress(hostname)) throw createBlockedError(hostname);
        const options: any = { lookup: lookupPublicAddress };
        return isHttps ? new HttpsAgent(options) : new HttpAgent(options);
    };
}

import { createServer, Server } from 'http';
import { AddressInfo } from 'net';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { SurveyPDF } from '../src/survey';
import { getImageUtils, IImageUtils, registerImageUtils } from '../src/utils/image';
import { ImageUtils } from '../src/utils/image/node';
import { isPublicAddress, lookupPublicAddress } from '../src/utils/image/node_agent';
import '../src/entries/pdf-base';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64');
const MAX_SIZE = 20 * 1024 * 1024;

let internalServer: Server;
let redirectServer: Server;
let internalPort: number;
let redirectPort: number;
let requests: string[];
let oldImageUtils: IImageUtils;
let warn: ReturnType<typeof vi.spyOn>;

const listen = (server: Server) => new Promise<number>(resolve =>
    server.listen(0, '127.0.0.1', () => resolve((server.address() as AddressInfo).port)));
const close = (server: Server) => new Promise<void>(resolve => {
    server.close(() => resolve());
    server.closeAllConnections();
});

beforeEach(async () => {
    requests = [];
    internalServer = createServer((req, res) => {
        requests.push(req.url);
        if(req.url === '/slow') return;
        if(req.url === '/big') {
            res.end(Buffer.concat([PNG, Buffer.alloc(MAX_SIZE)]));
            return;
        }
        res.end(PNG);
    });
    internalPort = await listen(internalServer);
    redirectServer = createServer((req, res) => {
        res.writeHead(302, { location: `http://127.0.0.1:${internalPort}/redirected` });
        res.end();
    });
    redirectPort = await listen(redirectServer);
    oldImageUtils = getImageUtils();
    registerImageUtils(new ImageUtils());
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(async () => {
    warn.mockRestore();
    registerImageUtils(oldImageUtils);
    await Promise.all([close(internalServer), close(redirectServer)]);
});

describe('Internal addresses are not requested', () => {
    test.each(['127.0.0.1', 'localhost', '2130706433', '0x7f.1', '0.0.0.0', '[::ffff:127.0.0.1]'])('%s', async (host) => {
        const info = await new ImageUtils().getImageInfo(`http://${host}:${internalPort}/image`);
        expect(requests).toEqual([]);
        expect(info.data).toBe('');
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toContain('allowedImageHosts');
    });

    test('a redirect from an allowed host', async () => {
        const info = await new ImageUtils().getImageInfo(`http://127.0.0.1:${redirectPort}/`, [`127.0.0.1:${redirectPort}`]);
        expect(requests).toEqual([]);
        expect(info.data).toBe('');
    });
});

describe('allowedImageHosts', () => {
    test.each([
        ['an IP address', '127.0.0.1', () => '127.0.0.1'],
        ['a host name in any case', 'localhost', () => 'LocalHost'],
        ['a host with a port', '127.0.0.1', () => `127.0.0.1:${internalPort}`],
    ])('%s', async (_, host, getEntry) => {
        const info = await new ImageUtils().getImageInfo(`http://${host}:${internalPort}/image`, [getEntry()]);
        expect(requests).toEqual(['/image']);
        expect(info.width).toBe(0.75);
    });

    test('an entry with a port does not allow other ports', async () => {
        await new ImageUtils().getImageInfo(`http://127.0.0.1:${internalPort}/image`, ['127.0.0.1:1']);
        expect(requests).toEqual([]);
    });

    test('an entry does not allow other hosts', async () => {
        await new ImageUtils().getImageInfo(`http://127.0.0.1:${internalPort}/image`, ['localhost', '7.0.0.1']);
        expect(requests).toEqual([]);
    });

    test('an image cached for a document that allows the host is not returned to other documents', async () => {
        const imageUtils = new ImageUtils();
        const url = `http://127.0.0.1:${internalPort}/image`;
        expect((await imageUtils.getImageInfo(url, ['127.0.0.1'])).data).not.toBe('');
        expect((await imageUtils.getImageInfo(url)).data).toBe('');
    });
});

describe('Request limits', () => {
    test('an oversized response is dropped', async () => {
        const info = await new ImageUtils().getImageInfo(`http://127.0.0.1:${internalPort}/big`, ['127.0.0.1']);
        expect(requests).toEqual(['/big']);
        expect(info.data).toBe('');
    });

    test('a request that hangs is dropped', async () => {
        const imageUtils = new ImageUtils();
        imageUtils['requestTimeout'] = 100;
        const info = await imageUtils.getImageInfo(`http://127.0.0.1:${internalPort}/slow`, ['127.0.0.1']);
        expect(requests).toEqual(['/slow']);
        expect(info.data).toBe('');
    });
});

describe('isPublicAddress', () => {
    test.each([
        '0.0.0.0', '10.1.2.3', '100.64.0.1', '100.100.100.200', '127.0.0.1', '168.63.129.16', '169.254.169.254',
        '172.16.0.1', '172.31.255.255', '192.0.0.192', '192.168.1.1', '198.18.0.1', '224.0.0.1', '255.255.255.255',
        '::', '::1', '::ffff:10.0.0.1', '::ffff:7f00:1', 'fc00::1', 'fd00:ec2::254', 'fe80::1', 'fe80::1%eth0', 'ff02::1',
        '2002:7f00:1::', '2001::1', '64:ff9b::169.254.169.254', '64:ff9b::a00:1', '64:ff9b:1::1'
    ])('%s is not public', (address) => {
        expect(isPublicAddress(address)).toBe(false);
    });

    test.each([
        '8.8.8.8', '100.63.255.255', '100.128.0.1', '172.15.255.255', '172.32.0.1', '192.167.1.1', '223.255.255.255',
        '2001:4860:4860::8888', '2606:4700::1111', '64:ff9b::8.8.8.8'
    ])('%s is public', (address) => {
        expect(isPublicAddress(address)).toBe(true);
    });
});

describe('lookupPublicAddress', () => {
    const lookup = (host: string, all: boolean) => new Promise<any[]>(resolve =>
        lookupPublicAddress(host, { all }, (...args: any[]) => resolve(args)));

    // dns.lookup returns IP addresses as they are, without a DNS request
    test('passes public addresses in both callback formats', async () => {
        expect(await lookup('8.8.8.8', true)).toEqual([null, [{ address: '8.8.8.8', family: 4 }]]);
        expect(await lookup('8.8.8.8', false)).toEqual([null, '8.8.8.8', 4]);
    });

    test('rejects internal addresses in both callback formats', async () => {
        expect((await lookup('10.0.0.1', true))[0]).toBeInstanceOf(Error);
        expect((await lookup('10.0.0.1', false))[0]).toBeInstanceOf(Error);
    });
});

describe('Survey responses', () => {
    const getUrl = () => `http://127.0.0.1:${internalPort}/image`;
    const getImageCount = async (json: any, data: any, options?: any) => {
        const survey = new SurveyPDF(json, options);
        survey.data = data;
        const pdf = Buffer.from(await survey.raw('arraybuffer') as ArrayBuffer).toString('latin1');
        return (pdf.match(/\/Subtype \/Image/g) || []).length;
    };
    const cases: Array<[string, any, () => any]> = [
        ['file', { elements: [{ type: 'file', name: 'q' }] }, () => ({ q: [{ name: 'a.png', type: 'image/png', content: getUrl() }] })],
        ['file with explicit size', { elements: [{ type: 'file', name: 'q', imageWidth: 50, imageHeight: 50 }] }, () => ({ q: [{ name: 'a.png', type: 'image/png', content: getUrl() }] })],
        ['signaturepad', { elements: [{ type: 'signaturepad', name: 'q' }] }, () => ({ q: getUrl() })],
    ];

    test.each(cases)('%s: an internal URL is not requested', async (_, json, getData) => {
        expect(await getImageCount(json, getData())).toBe(0);
        expect(requests).toEqual([]);
    });

    test.each(cases)('%s: an internal URL is exported if its host is allowed', async (_, json, getData) => {
        expect(await getImageCount(json, getData(), { allowedImageHosts: ['127.0.0.1'] })).toBeGreaterThan(0);
        expect(requests).toEqual(['/image']);
    });
});

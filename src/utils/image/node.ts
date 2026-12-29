import { IImageInfo, IImageUtils, BaseImageUtils } from '.';
import fetch from 'node-fetch';
import { imageSize } from 'image-size';
import { createAgentSelector } from './node_agent';
export class ImageUtils extends BaseImageUtils implements IImageUtils {
    protected requestTimeout: number = 30000;
    protected maxResponseSize: number = 20 * 1024 * 1024;
    protected maxRedirects: number = 5;
    protected async _getImageInfo(url: string, allowedHosts?: Array<string>): Promise<IImageInfo> {
        const pxToPt: number = 72.0 / 96.0;
        let data: Uint8Array;
        if (typeof url === 'string' && url.startsWith('data:')) {
            data = Buffer.from(url.split(',')[1] || '', 'base64');
        } else {
            const res = await fetch(url, {
                agent: createAgentSelector(allowedHosts),
                timeout: this.requestTimeout,
                size: this.maxResponseSize,
                follow: this.maxRedirects
            });
            data = new Uint8Array(await res.arrayBuffer());
        }
        const size = imageSize(data);
        return { data: data as Uint8Array<ArrayBuffer>, width: size.width * pxToPt, height: size.height * pxToPt, id: this.getImageId() };
    }
}
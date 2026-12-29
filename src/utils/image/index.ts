export interface IImageInfo {
    data: string | Uint8Array<ArrayBuffer>;
    width: number;
    id?: string;
    height: number;
}
export interface IImageUtils {
    getImageInfo(url: string, allowedHosts?: Array<string>): Promise<IImageInfo>;
    applyImageFit(imageInfo: IImageInfo, imageFit: 'cover' | 'fill' | 'contain', targetWidth: number, targetHeight: number): Promise<IImageInfo>;
    clear(): void;
}

export class BaseImageUtils implements IImageUtils {
    private hash: {[index: string]: IImageInfo} = {};
    private imageId: number = 1;
    protected getImageId(): string {
        return `image_${this.imageId++}`;
    }
    protected async _getImageInfo(url: string, allowedHosts?: Array<string>): Promise<IImageInfo> {
        return { data: url, width: 0, height: 0, id: this.getImageId() };
    }
    async getImageInfo(url: string, allowedHosts?: Array<string>): Promise<IImageInfo> {
        // The cache is shared between documents that can allow different hosts
        const key = allowedHosts?.length ? JSON.stringify([url, allowedHosts]) : url;
        if(!this.hash[key]) {
            try {
                this.hash[key] = await this._getImageInfo(url, allowedHosts);
            } catch {
                this.hash[key] = this.emptyImage;
            }
        }
        return this.hash[key];
    }
    async applyImageFit(imageInfo: IImageInfo, imageFit: 'cover' | 'fill' | 'contain', targetWidth: number, targetHeight: number): Promise<IImageInfo> {
        if(imageFit == 'fill') {
            return { data: imageInfo.data, id: imageInfo.id, width: targetWidth, height: targetHeight };
        }
        if((imageFit == 'contain' || imageFit == 'cover') && !!imageInfo.width && !!imageInfo.height && !!targetWidth && !!targetWidth) {
            const scale = Math.min(targetWidth / imageInfo.width, targetHeight / imageInfo.height);
            return { data: imageInfo.data, id: imageInfo.id, width: imageInfo.width * scale, height: imageInfo.height * scale };
        } else {
            return imageInfo;
        }
    }
    protected get emptyImage(): IImageInfo {
        return { data: '', width: 0, height: 0, id: 'image_0' };
    }
    clear() {
        this.hash = {};
        this.imageId = 1;
    }
}

let imageUtils: IImageUtils = new BaseImageUtils();
export function getImageUtils(): IImageUtils {
    return imageUtils;
}
export function registerImageUtils(val: IImageUtils) {
    imageUtils = val;
}
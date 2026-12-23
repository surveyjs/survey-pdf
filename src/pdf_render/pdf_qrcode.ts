import { IPdfBrickOptions, PdfBrick } from './pdf_brick';
import { DocController, IRect } from '../doc_controller';

export interface IQrCodeBrickOptions extends IPdfBrickOptions {
    matrix: Array<Array<boolean>> | null;
    margin: number;
}

export class QrCodeBrick extends PdfBrick {
    public constructor(controller: DocController, rect: IRect, protected options: IQrCodeBrickOptions) {
        super(controller, rect);
    }
    public async renderInteractive(): Promise<void> {
        const matrix = this.options.matrix;
        if (!matrix) return;
        const margin = this.options.margin;
        const size = Math.min(this.contentRect.width, this.contentRect.height);
        const cellSize = size / (matrix.length + margin * 2);
        const { xLeft, yTop } = this.contentRect;
        const doc = this.controller.doc;
        // Scanners need the light quiet zone around the code, also on a colored page background.
        this.controller.setFillColor('#ffffff');
        doc.rect(xLeft, yTop, size, size, 'F');
        this.controller.restoreFillColor();
        this.controller.setFillColor('#000000');
        for (let y = 0; y < matrix.length; y++) {
            let x = 0;
            while (x < matrix.length) {
                if (!matrix[y][x]) {
                    x++;
                    continue;
                }
                const start = x;
                while (x < matrix.length && matrix[y][x]) x++;
                doc.rect(xLeft + (start + margin) * cellSize, yTop + (y + margin) * cellSize, (x - start) * cellSize, cellSize, 'F');
            }
        }
        this.controller.restoreFillColor();
    }
}

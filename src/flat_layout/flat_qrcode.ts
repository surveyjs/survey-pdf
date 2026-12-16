import { createQrCodeMatrix, QuestionQrCodeModel } from 'survey-core';
import { IPoint } from '../doc_controller';
import { FlatQuestion } from './flat_question';
import { FlatRepository } from './flat_repository';
import { IPdfBrick } from '../pdf_render/pdf_brick';
import { QrCodeBrick } from '../pdf_render/pdf_qrcode';
import { SurveyHelper } from '../helper_survey';

export class FlatQrCode extends FlatQuestion<QuestionQrCodeModel> {
    protected question: QuestionQrCodeModel;
    public async generateFlatsContent(point: IPoint): Promise<IPdfBrick[]> {
        const availableWidth = SurveyHelper.getPageAvailableWidth(this.controller);
        const margin = this.question.renderedMargin;
        const matrix = createQrCodeMatrix(this.question.renderedText, { version: this.question.renderedVersion, errorCorrection: this.question.renderedErrorCorrection });
        // Same as an Image with imageHeight "auto" and no imageLink: a zero-height row, not a reserved box.
        if (!matrix) {
            return [new QrCodeBrick(this.controller, SurveyHelper.createRect(point, availableWidth, 0), { matrix: null, margin: margin })];
        }
        const size = Math.min(SurveyHelper.parseWidth(this.question.renderedSize.toString(), availableWidth, 1, 'px'), availableWidth);
        return [new QrCodeBrick(this.controller, SurveyHelper.createRect(point, size, size), { matrix: matrix, margin: margin })];
    }
}

FlatRepository.getInstance().register('qrcode', FlatQrCode);

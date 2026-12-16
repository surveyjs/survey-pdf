import { createQrCodeMatrix, QuestionQrCodeModel } from 'survey-core';
import { IPoint } from '../doc_controller';
import { FlatQuestion } from './flat_question';
import { FlatRepository } from './flat_repository';
import { IPdfBrick } from '../pdf_render/pdf_brick';
import { QrCodeBrick } from '../pdf_render/pdf_qrcode';
import { SurveyHelper } from '../helper_survey';

export class FlatQrCode extends FlatQuestion<QuestionQrCodeModel> {
    public static margin: number = 4;
    protected question: QuestionQrCodeModel;
    public async generateFlatsContent(point: IPoint): Promise<IPdfBrick[]> {
        const availableWidth = SurveyHelper.getPageAvailableWidth(this.controller);
        const matrix = createQrCodeMatrix(this.question.renderedText);
        // Same as an Image with imageHeight "auto" and no imageLink: a zero-height row, not a reserved box.
        if (!matrix) {
            return [new QrCodeBrick(this.controller, SurveyHelper.createRect(point, availableWidth, 0), { matrix: null, margin: FlatQrCode.margin })];
        }
        const size = Math.min(SurveyHelper.parseWidth(this.question.renderedSize.toString(), availableWidth, 1, 'px'), availableWidth);
        return [new QrCodeBrick(this.controller, SurveyHelper.createRect(point, size, size), { matrix: matrix, margin: FlatQrCode.margin })];
    }
}

FlatRepository.getInstance().register('qrcode', FlatQrCode);

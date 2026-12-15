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
        const matrix = createQrCodeMatrix(this.question.renderedText);
        if (!matrix) return [];
        const availableWidth = SurveyHelper.getPageAvailableWidth(this.controller);
        const size = Math.min(SurveyHelper.parseWidth(this.question.renderedSize.toString(), availableWidth, 1, 'px'), availableWidth);
        const rect = SurveyHelper.createRect(point, size, size);
        return [new QrCodeBrick(this.controller, rect, { matrix: matrix, margin: FlatQrCode.margin })];
    }
}

FlatRepository.getInstance().register('qrcode', FlatQrCode);

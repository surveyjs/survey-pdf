import { test, expect } from 'vitest';
import { createQrCodeMatrix, QuestionQrCodeModel } from 'survey-core';
import { SurveyPDF } from '../src/survey';
import { DocController } from '../src/doc_controller';
import { TestHelper } from '../src/helper_test';
import { SurveyHelper } from '../src/helper_survey';
import { FlatQrCode } from '../src/flat_layout/flat_qrcode';
import { QrCodeBrick } from '../src/pdf_render/pdf_qrcode';
import { FlatRepository } from '../src/flat_layout/flat_repository';

async function generateBricks(json: any, data?: any): Promise<{ bricks: Array<any>, controller: DocController }> {
    const survey: SurveyPDF = new SurveyPDF(json, TestHelper.defaultOptions);
    if (data) survey.data = data;
    const controller: DocController = new DocController(TestHelper.defaultOptions);
    const question = survey.getAllQuestions()[0] as QuestionQrCodeModel;
    const flat = new FlatQrCode(survey, question, controller, {});
    const bricks = await flat.generateFlatsContent(controller.leftTopPoint);
    return { bricks, controller };
}

test('FlatQrCode is registered for the qrcode question', () => {
    expect(FlatRepository.getInstance().isTypeRegistered('qrcode')).toBe(true);
});

test('Check QR code brick size', async () => {
    const { bricks, controller } = await generateBricks({
        elements: [{ type: 'qrcode', name: 'q1', titleLocation: 'hidden', text: 'https://surveyjs.io', qrSize: 120 }]
    });
    expect(bricks).toHaveLength(1);
    const brick = bricks[0] as QrCodeBrick;
    expect(brick instanceof QrCodeBrick).toBe(true);
    expect(brick.xLeft).toBe(controller.leftTopPoint.xLeft);
    expect(brick.yTop).toBe(controller.leftTopPoint.yTop);
    expect(brick.width).toBeCloseTo(90);
    expect(brick.height).toBeCloseTo(90);
    expect(brick['options'].matrix).toEqual(createQrCodeMatrix('https://surveyjs.io'));
    expect(brick['options'].margin).toBe(4);
});

test('Check QR code brick does not exceed the page width', async () => {
    const { bricks, controller } = await generateBricks({
        elements: [{ type: 'qrcode', name: 'q1', text: 'https://surveyjs.io', qrSize: 5000 }]
    });
    const availableWidth = SurveyHelper.getPageAvailableWidth(controller);
    expect(bricks[0].width).toBeCloseTo(availableWidth);
    expect(bricks[0].height).toBeCloseTo(availableWidth);
});

test('Check QR code without text or with too long text collapses like an empty image', async () => {
    for (const text of [undefined, 'a'.repeat(3000)]) {
        const { bricks, controller } = await generateBricks({ elements: [{ type: 'qrcode', name: 'q1', text: text, qrSize: 160 }] });
        expect(bricks).toHaveLength(1);
        expect(bricks[0].width).toBeCloseTo(SurveyHelper.getPageAvailableWidth(controller));
        expect(bricks[0].height).toBeCloseTo(0);
        expect(bricks[0]['options'].matrix).toBeNull();
        const rects: Array<any> = [];
        controller.doc.rect = <any>(() => rects.push(true));
        await bricks[0].renderInteractive();
        expect(rects).toHaveLength(0);
    }
});

test('Check QR code uses version, error correction and margin', async () => {
    const { bricks } = await generateBricks({
        elements: [{ type: 'qrcode', name: 'q1', text: 'https://surveyjs.io', version: 5, errorCorrection: 'H', margin: 1 }]
    });
    expect(bricks[0]['options'].margin).toBe(1);
    expect(bricks[0]['options'].matrix).toEqual(createQrCodeMatrix('https://surveyjs.io', { version: 5, errorCorrection: 'H' }));
    expect(bricks[0]['options'].matrix).not.toEqual(createQrCodeMatrix('https://surveyjs.io'));
});

test('Check QR code with piped text', async () => {
    const { bricks } = await generateBricks({
        elements: [
            { type: 'qrcode', name: 'q1', text: 'https://surveyjs.io/?id={ticket}' },
            { type: 'text', name: 'ticket' }
        ]
    }, { ticket: 'A-42' });
    expect(bricks[0]['options'].matrix).toEqual(createQrCodeMatrix('https://surveyjs.io/?id=A-42'));
});

test('Check QR code brick render', async () => {
    const { bricks, controller } = await generateBricks({
        elements: [{ type: 'qrcode', name: 'q1', text: 'https://surveyjs.io', qrSize: 116 }]
    });
    const brick = bricks[0] as QrCodeBrick;
    const matrix: Array<Array<boolean>> = brick['options'].matrix;
    const rects: Array<any> = [];
    controller.doc.rect = <any>((x: number, y: number, w: number, h: number, style: string) => {
        rects.push({ x, y, w, h, style, color: controller.doc.getFillColor() });
    });
    controller.doc.setFillColor('#ff0000');
    await brick.renderInteractive();
    expect(controller.doc.getFillColor()).toBe('#ff0000');

    const size = brick.width;
    const cellSize = size / (matrix.length + 8);
    expect(rects[0]).toEqual({ x: brick.xLeft, y: brick.yTop, w: size, h: size, style: 'F', color: '#ffffff' });
    const darkRects = rects.slice(1);
    darkRects.forEach(rect => {
        expect(rect.style).toBe('F');
        expect(rect.color).toBe('#000000');
        expect(rect.h).toBeCloseTo(cellSize);
    });
    const painted: Array<Array<boolean>> = matrix.map(row => row.map(() => false));
    darkRects.forEach(rect => {
        const row = Math.round((rect.y - brick.yTop) / cellSize) - 4;
        const start = Math.round((rect.x - brick.xLeft) / cellSize) - 4;
        const length = Math.round(rect.w / cellSize);
        for (let x = start; x < start + length; x++) {
            expect(painted[row][x]).toBe(false);
            painted[row][x] = true;
        }
    });
    expect(painted).toEqual(matrix);
    expect(darkRects.length).toBeLessThan(matrix.reduce((count, row) => count + row.filter(cell => cell).length, 0));
});

test('Check questions after an empty QR code stay below the code', async () => {
    const survey: SurveyPDF = new SurveyPDF({
        title: 'Survey New Design Test',
        elements: [
            { type: 'qrcode', name: 'qr-link', text: 'https://surveyjs.io', qrSize: 160 },
            { type: 'text', name: 'ticket', title: 'Ticket number' },
            { type: 'qrcode', name: 'qr-ticket', text: 'https://example.com/tickets/{ticket}', qrSize: 160 },
            { type: 'qrcode', name: 'qr-empty', qrSize: 160 },
            { type: 'text', name: 'name', title: 'Text' },
            { type: 'text', name: 'email', title: 'Text Email' }
        ]
    }, TestHelper.defaultOptions);
    const bricks: { [name: string]: Array<any> } = {};
    survey.onRenderQuestion.add((_, options) => {
        bricks[options.question.name] = options.bricks;
    });
    await survey.raw();
    expect(bricks['qr-empty']).toHaveLength(1);
    expect(bricks['qr-empty'][0].contentRect.height).toBeCloseTo(0);
    expect(bricks['ticket'][0].yTop).toBeGreaterThanOrEqual(bricks['qr-link'][0].yBot);
    expect(bricks['qr-ticket'][0].yTop).toBeGreaterThanOrEqual(bricks['ticket'][0].yBot);
    expect(bricks['qr-empty'][0].yTop).toBeGreaterThanOrEqual(bricks['qr-ticket'][0].yBot);
    expect(bricks['name'][0].yTop).toBeGreaterThanOrEqual(bricks['qr-empty'][0].yBot);
    expect(bricks['email'][0].yTop).toBeGreaterThanOrEqual(bricks['name'][0].yBot);
});

test('Check QR code in a generated PDF', async () => {
    const survey: SurveyPDF = new SurveyPDF({
        elements: [{ type: 'qrcode', name: 'q1', title: 'Scan me', text: 'https://surveyjs.io' }]
    }, TestHelper.defaultOptions);
    const pdf = await survey.raw();
    expect(pdf.indexOf('%PDF')).toBe(0);
});

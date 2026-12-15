import { test, expect, vi } from 'vitest';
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

test('Check QR code without text or with too long text', async () => {
    expect((await generateBricks({ elements: [{ type: 'qrcode', name: 'q1' }] })).bricks).toHaveLength(0);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect((await generateBricks({ elements: [{ type: 'qrcode', name: 'q1', text: 'a'.repeat(3000) }] })).bricks).toHaveLength(0);
    warn.mockRestore();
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

test('Check QR code in a generated PDF', async () => {
    const survey: SurveyPDF = new SurveyPDF({
        elements: [{ type: 'qrcode', name: 'q1', title: 'Scan me', text: 'https://surveyjs.io' }]
    }, TestHelper.defaultOptions);
    const pdf = await survey.raw();
    expect(pdf.indexOf('%PDF')).toBe(0);
});

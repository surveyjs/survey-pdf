import { jsPDF, jsPDFOptions } from 'jspdf';
import { IHTMLRenderType } from './flat_layout/flat_html';
import { SurveyHelper } from './helper_survey';
import { LocalizableString } from 'survey-core';
// import Fonts from './fonts';
import { getPatchedAcroFormCheckBox, getPatchedAcroFormComboBox, getPatchedAcroFormRadioButton, getPatchedAcroFormTextField } from './jspdf_plugins/acroform_patched';
import './jspdf_plugins/acroform.js';
import './jspdf_plugins/from_html.js';
import { ITextStyle } from './style/types';

export interface IPoint {
    /**
     * An X-coordinate for the left element edge.
     */
    xLeft: number;
    /**
     * A Y-coordinate for the top element edge.
     */
    yTop: number;
}
/**
 * An interface that describes a rectangle.
 */
export interface IRect extends IPoint {
    /**
     * An X-coordinate for the right element edge.
     */
    xRight: number;
    /**
     * A Y-coordinate for the bottom element edge.
     */
    yBot: number;
}
export interface ISize {
    width: number;
    height: number;
}
export interface IMarginLR {
    /**
     * A left margin.
     */
    left?: number;
    /**
     * A right margin.
     */
    right?: number;
}
/**
 * An interface that describes margins.
 */
export interface IMargin extends IMarginLR {
    /**
     * A top margin.
     */
    top?: number;
    /**
     * A bottom margin.
     */
    bot?: number;
}
/**
 * PDF document configuration. Pass it as the second argument to the `SurveyPDF` constructor:
 *
 * ```js
 * const surveyPdf = new SurveyPDF.SurveyPDF(surveyJson, pdfDocOptions);
 *
 * // In modular applications:
 * import { SurveyPDF } from "survey-pdf";
 * const surveyPdf = new SurveyPDF(surveyJson, pdfDocOptions);
 * ```
 */
export interface IDocOptions {
    /**
     * Page orientation.
     *
     * Possible values:
     *
     * - `"p"` (default) - Portrait orientation.
     * - `"l"` - Landscape orientation.
     *
     * @see format
     */
    orientation?: 'p' | 'l';

    /**
     * Page format.
     *
     * Possible values:
     *
     * - `"a0"` - `"a10"` (`"a4"` is default)
     * - `"b0"` - `"b10"`
     * - `"c0"` - `"c10"`
     * - `"dl"`
     * - `"letter"`
     * - `"government-letter"`
     * - `"legal"`
     * - `"junior-legal"`
     * - `"ledger"`
     * - `"tabloid"`
     * - `"credit-card"`
     * - `[width, height]` - Custom page size in millimeters, for example, `[210, 297]`.
     *
     * [View Demo](https://surveyjs.io/pdf-generator/examples/save-completed-forms-as-pdf-files/ (linkStyle))
     * @see orientation
     */
    format?: string | number[];

    /**
     * Font size in points.
     *
     * Default value: 14
     *
     * @see fontName
     */
    fontSize?: number;

    /**
     * Font name.
     *
     * Possible values:
     *
     * - `"Helvetica"` (default)
     * - `"Courier"`
     * - `"Times"`
     * - `"Symbol"`
     * - `"ZapfDingbats"`
     * - [Custom font name](https://surveyjs.io/pdf-generator/documentation/customize-pdf-form-settings#custom-fonts)
     *
     * [View Demo](https://surveyjs.io/pdf-generator/examples/change-font-in-pdf-form/ (linkStyle))
     * @see fontSize
     */
    fontName?: string;

    base64Normal?: string;
    base64Bold?: string;
    /**
     * Specifies whether to apply a custom font to [HTML questions](https://surveyjs.io/form-library/examples/questiontype-html/).
     *
     * Default value: `false`
     *
     * [View Demo](https://surveyjs.io/pdf-generator/examples/change-font-in-pdf-form/ (linkStyle))
     * @see htmlRenderAs
     */
    useCustomFontInHtml?: boolean;

    /**
     * Page margins.
     *
     * Set this property to an object with the following fields: `top`, `bot`, `left`, `right`.
     *
     * [View Demo](https://surveyjs.io/pdf-generator/examples/save-completed-forms-as-pdf-files/ (linkStyle))
     */
    margins?: IMargin;

    /**
     * Specifies how to render [HTML questions](https://surveyjs.io/Documentation/Library?id=questionhtmlmodel) into PDF.
     *
     * Possible values:
     *
     * - `"standard"` - Render HTML questions as selectable text.
     * - `"image"` - Render HTML questions as images.
     * - `"auto"` (default) - Select between the `"standard"` and `"image"` modes automatically based on the HTML content.
     *
     * [View Demo](https://surveyjs.io/pdf-generator/examples/split-html-image-across-pages/ (linkStyle))
     *
     * You can override this property for an individual HTML question. Set the question's `renderAs` property to `"standard"` or `"image"` in the survey JSON schema.
     * @see useCustomFontInHtml
     */
    htmlRenderAs?: IHTMLRenderType;

    /**
     * Specifies how to render [Matrix](https://surveyjs.io/Documentation/Library?id=questionmatrixmodel), [Matrix Dropdown](https://surveyjs.io/Documentation/Library?id=questionmatrixdropdownmodel), and [Matrix Dynamic](https://surveyjs.io/Documentation/Library?id=questionmatrixdynamicmodel) questions into PDF.
     *
     * Possible values:
     *
     * - `"list"` - Render matrix-like questions as lists.
     * - `"auto"` (default) - Render matrix-like questions as tables if they fit into the available space. Otherwise, render the questions as lists.
     *
     * You can override this property for an individual matrix-like question. Set the question's `renderAs` property to `"list"` in the survey JSON schema.
     * @see [IDynamicContentOptions.conditionalMatrixColumns](/pdf-generator/documentation/api-reference/idynamiccontentoptions#conditionalMatrixColumns)
     * @see [IDynamicContentOptions.conditionalMatrixRows](/pdf-generator/documentation/api-reference/idynamiccontentoptions#conditionalMatrixRows)
     */
    matrixRenderAs?: 'auto' | 'list';
    useLegacyBooleanRendering?: boolean;
    /**
     * Specifies how to render read-only questions.
     *
     * Possible values:
     *
     * - `"text"` - Render read-only questions as plain text and custom primitives.
     * - `"acroform"` - Use Adobe AcroForms to render questions that support them as interactive form elements switched to their native read-only state. Other questions are rendered in `"text"` mode.
     * - `"auto"` (default) - Prefer the `"text"` mode but use `"acroform"` for [File Upload](https://surveyjs.io/form-library/documentation/api-reference/file-model) questions and links.
     */
    readonlyRenderAs?: 'auto' | 'text' | 'acroform';

    textFieldRenderAs?: 'singleLine' | 'multiLine';

    /**
     * Specifies whether to compress the PDF document. Compressed documents do not support [custom fonts](https://surveyjs.io/Documentation/Pdf-Export?id=Customization-ChangeFonts#use-custom-font).
     *
     * Default value: `false`
     */
    compress?: boolean;

    /**
     * Specifies whether to apply `imageFit` settings specified in the survey JSON schema to exported images.
     *
     * Default value: `false`
     *
     * This property applies the following settings:
     *
     * - [`imageFit`](https://surveyjs.io/form-library/documentation/api-reference/add-image-to-survey#imageFit) to exported [Image](https://surveyjs.io/form-library/documentation/api-reference/add-image-to-survey) questions
     * - [`imageFit`](https://surveyjs.io/form-library/documentation/api-reference/image-picker-question-model#imageFit) to exported [Image Picker](https://surveyjs.io/form-library/documentation/api-reference/image-picker-question-model) questions
     * - [`logoFit`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#logoFit) to an exported logo in the survey header
     *
     * If you enable the `applyImageFit` property, the quality of images may be lower because they pass through several conversions. If `applyImageFit` is disabled, exported images fill the entire container and do not preserve their aspect ratio, but their quality remains the same because they are exported as is.
     */
    applyImageFit?: boolean;

    // Node.js only. Hosts with internal addresses from which images can be loaded, for example,
    // ["localhost:3000", "files.intranet"]. An entry without a port allows all ports.
    allowedImageHosts?: Array<string>;

    /**
     * Specifies whether the PDF document contains text in right-to-left languages.
     *
     * Default value: `false`
     */
    isRTL?: boolean;
    /**
     * Specifies whether to include only selected choices when PDF Generator renders a [Multi-Select Dropdown (Tag Box)](https://surveyjs.io/form-library/examples/how-to-create-multiselect-tag-box/) question.
     *
     * Default value: `false` (include all choices)
     * @see [IDynamicContentOptions.conditionalChoices](/pdf-generator/documentation/api-reference/idynamiccontentoptions#conditionalChoices)
     */
    tagboxSelectedChoicesOnly?: boolean;

    htmlToImageQuality?: number;
    /**
     * Specifies the height of the Other input field in rows.
     *
     * Default value: 2
     * @since 3.0.0
     * @see [IDynamicContentOptions.choiceComments](/pdf-generator/documentation/api-reference/idynamiccontentoptions#choiceComments)
     */
    otherRowsCount?: number;
    showNavigation?: boolean;
    /**
     * Specifies which dynamic content to include in the PDF document regardless of the current survey answers.
     *
     * For more information, refer to the following documentation article or API reference:
     *
     * [Documentation: Dynamic Content](/pdf-generator/documentation/customize-pdf-form-settings#dynamic-content (linkStyle))
     *
     * [API Reference: IDynamicContentOptions](/pdf-generator/documentation/api-reference/idynamiccontentoptions (linkStyle))
     */
    dynamicContent?: IDynamicContentOptions;
}

/**
 * Options for including dynamic content in the PDF document regardless of the current survey answers.
 *
 * Assign an object with these options to the [`IDocOptions.dynamicContent`](/pdf-generator/documentation/api-reference/idocoptions#dynamicContent) property:
 *
 * ```js
 * const pdfDocOptions = {
 *   dynamicContent: {
 *     choiceComments: true,
 *     // ...
 *   }
 * };
 *
 * const surveyPdf = new SurveyPDF.SurveyPDF(surveyJson, pdfDocOptions);
 *
 * // In modular applications:
 * import { SurveyPDF } from "survey-pdf";
 *
 * const surveyPdf = new SurveyPDF(surveyJson, pdfDocOptions);
 * ```
 *
 * [Documentation: Dynamic Content](/pdf-generator/documentation/customize-pdf-form-settings#dynamic-content (linkStyle))
 */
export interface IDynamicContentOptions {
    /**
     * Specifies whether to include [configured comment areas](/form-library/examples/individual-checkbox-comments/) for unselected choices.
     *
     * Default value: `false`
     * @see [IDocOptions.otherRowsCount](/pdf-generator/documentation/api-reference/idocoptions#otherRowsCount)
     * @see choiceNestedContent
     */
    choiceComments?: boolean;

    /**
     * Specifies whether to include [nested content](/form-library/examples/nest-follow-up-questions-within-choice-options/) for unselected choices.
     *
     * Default value: `false`
     * @see choiceComments
     * @see conditionalElements
     */
    choiceNestedContent?: boolean;

    /**
     * Specifies whether to include choices hidden by visibility conditions.
     *
     * Default value: `false`
     * @see [IDocOptions.tagboxSelectedChoicesOnly](/pdf-generator/documentation/api-reference/idocoptions#tagboxSelectedChoicesOnly)
     * @see conditionalElements
     */
    conditionalChoices?: boolean;

    /**
     * Specifies whether to include questions, panels, and pages hidden by visibility conditions.
     *
     * Default value: `false`
     * @see choiceNestedContent
     * @see conditionalChoices
     */
    conditionalElements?: boolean;

    /**
     * Specifies whether to include matrix columns hidden by visibility conditions.
     *
     * Default value: `false`
     * @see [IDocOptions.matrixRenderAs](/pdf-generator/documentation/api-reference/idocoptions#matrixRenderAs)
     * @see conditionalMatrixRows
     */
    conditionalMatrixColumns?: boolean;

    /**
     * Specifies whether to include matrix rows hidden by visibility conditions.
     *
     * Default value: `false`
     * @see [IDocOptions.matrixRenderAs](/pdf-generator/documentation/api-reference/idocoptions#matrixRenderAs)
     * @see conditionalMatrixColumns
     */
    conditionalMatrixRows?: boolean;
}

export class DocOptions implements IDocOptions {
    public static readonly MM_TO_PT = 72 / 25.4;
    protected _orientation: 'l' | 'p';
    protected _format: string | number[];
    protected _fontSize: number = 6;
    protected _htmlToImageQuality: number;
    protected _fontName: string;
    public static SEGOE_NORMAL: string;
    public static SEGOE_BOLD: string;
    protected _base64Normal: string = undefined;
    protected _base64Bold: string = undefined;
    protected _useCustomFontInHtml: boolean;
    protected _margins!: IMargin;
    protected _htmlRenderAs: IHTMLRenderType;
    protected _matrixRenderAs: 'auto' | 'list';
    protected _readonlyRenderAs: 'auto' | 'text' | 'acroform';
    protected _compress: boolean;
    protected _applyImageFit: boolean;
    protected _allowedImageHosts: Array<string>;
    protected _useLegacyBooleanRendering: boolean;
    protected _isRTL: boolean;
    protected _tagboxSelectedChoicesOnly: boolean;
    protected _otherRowsCount: number;
    protected _dynamicContent: IDynamicContentOptions;
    public constructor(options: IDocOptions) {
        if (typeof options.orientation === 'undefined') {
            if (typeof options.format === 'undefined' ||
                options.format[0] < options.format[1]) {
                this._orientation = 'p';
            }
            else this._orientation = 'l';
        }
        else this._orientation = options.orientation;
        this._format = options.format || 'a4';
        if (Array.isArray(this._format)) {
            this._format = this._format.map(f => f * DocOptions.MM_TO_PT);
        }
        if(!options.fontName) {
            if(!DocOptions.SEGOE_BOLD && !DocOptions.SEGOE_NORMAL) {
                this._fontName = 'helvetica';
            } else {
                this._fontName = 'segoe';
            }
        } else {
            this._fontName = options.fontName;
        }
        if ((typeof options.fontName !== 'undefined' &&
            (typeof options.base64Normal !== 'undefined' ||
                typeof options.base64Bold !== 'undefined'))) {
            this._base64Normal = options.base64Normal || options.base64Bold;
            this._base64Bold = options.base64Bold || options.base64Normal;
        }
        else if (this.fontName === 'segoe') {
            // this._base64Normal = Fonts.SEGOE_NORMAL;
            // this._base64Bold = Fonts.SEGOE_BOLD;
            this._base64Normal = DocOptions.SEGOE_NORMAL;
            this._base64Bold = DocOptions.SEGOE_BOLD;
        }
        this._margins = SurveyHelper.clone(options.margins);
        this._htmlRenderAs = options.htmlRenderAs || 'auto';
        this._matrixRenderAs = options.matrixRenderAs || 'auto';
        this._readonlyRenderAs = options.readonlyRenderAs || 'auto';
        this._compress = options.compress || false;
        this._applyImageFit = options.applyImageFit || false;
        this._allowedImageHosts = options.allowedImageHosts || [];
        this._useLegacyBooleanRendering = options.useLegacyBooleanRendering || false;
        this._isRTL = options.isRTL || false;
        this._tagboxSelectedChoicesOnly = options.tagboxSelectedChoicesOnly || false;
        this._htmlToImageQuality = options.htmlToImageQuality ?? 1;
        this._otherRowsCount = options.otherRowsCount ?? 2;
        this._dynamicContent = SurveyHelper.mergeObjects({
            choiceComments: false,
            choiceNestedContent: false,
            conditionalChoices: false,
            conditionalElements: false,
            conditionalMatrixColumns: false,
            conditionalMatrixRows: false
        }, options.dynamicContent || {});
    }
    textFieldRenderAs?: 'singleLine' | 'multiLine';
    showNavigation?: boolean;
    public get leftTopPoint(): IPoint {
        return {
            xLeft: this.margins.left,
            yTop: this.margins.top
        };
    }
    public get fontSize(): number {
        return this._fontSize;
    }
    public get fontName(): string {
        return this._fontName;
    }
    public get base64Normal(): string {
        return this._base64Normal;
    }
    public get base64Bold(): string {
        return this._base64Bold;
    }
    public get useCustomFontInHtml(): boolean {
        return this._useCustomFontInHtml;
    }
    public get margins(): IMargin {
        return this._margins;
    }
    public get format(): string | number[] {
        return this._format;
    }
    public get orientation(): 'l' | 'p' {
        return this._orientation;
    }
    public get htmlRenderAs(): IHTMLRenderType {
        return this._htmlRenderAs;
    }
    public get matrixRenderAs(): 'auto' | 'list' {
        return this._matrixRenderAs;
    }
    public get readonlyRenderAs(): 'auto' | 'text' | 'acroform' {
        return this._readonlyRenderAs;
    }
    public get compress(): boolean {
        return this._compress;
    }
    public get applyImageFit(): boolean {
        return this._applyImageFit;
    }
    public get allowedImageHosts(): Array<string> {
        return this._allowedImageHosts;
    }
    public get useLegacyBooleanRendering(): boolean {
        return this._useLegacyBooleanRendering;
    }
    public get isRTL(): boolean {
        return this._isRTL;
    }
    public get tagboxSelectedChoicesOnly(): boolean {
        return this._tagboxSelectedChoicesOnly;
    }
    public get htmlToImageQuality(): number {
        return this._htmlToImageQuality;
    }
    public get otherRowsCount(): number {
        return this._otherRowsCount;
    }
    public get dynamicContent(): IDynamicContentOptions {
        return this._dynamicContent;
    }
}

/**
 * The `DocController` object includes an API that allows you to configure main PDF document properties (font, margins, page width and height).
 *
 * [View Demo](https://surveyjs.io/pdf-generator/examples/change-font-in-pdf-form/ (linkStyle))
 */
export class DocController extends DocOptions {
    private _doc: jsPDF;
    private _helperDoc: jsPDF;
    private _fontStyle: string;
    private marginsStack: IMarginLR[];
    public constructor(options: IDocOptions = {}) {
        super(options);
        const jspdfOptions: jsPDFOptions = {
            orientation: this.orientation,
            unit: 'pt',
            format: this.format,
            compress: this.compress,
        };
        this._doc = new jsPDF(jspdfOptions);
        if (typeof this.base64Normal !== 'undefined' && !SurveyHelper.isFontExist(this, this.fontName)) {
            DocController.addFont(this.fontName, this.base64Normal, 'normal');
            DocController.addFont(this.fontName, this.base64Bold, 'bold');
            this._doc = new jsPDF(jspdfOptions);
        }
        this._useCustomFontInHtml = options.useCustomFontInHtml && SurveyHelper.isFontExist(this, this.fontName);
        this._helperDoc = new jsPDF(jspdfOptions);
        this._doc.setFont('helvetica');
        this._helperDoc.setFont('helvetica');
        this._doc.setFontSize(6);
        this._helperDoc.setFontSize(6);
        this._fontStyle = 'normal';
        this.marginsStack = [];
    }
    public static customFonts: { [name: string]: { normal: string, bold: string, italic: string, bolditalic: string } } = {};
    /**
     * Adds a custom font to the PDF Generator.
     *
     * [View Demo](https://surveyjs.io/pdf-generator/examples/change-font-in-pdf-form/ (linkStyle))
     * @param fontName A custom name that you will use to apply the custom font.
     * @param base64 The custom font as a Base64-encoded string. To encode your font to Base64, obtain it as a TTF file and use any TTF-to-Base64 online converter.
     * @param fontStyle The style of the custom font: `"normal"`, `"bold"`, `"italic"`, or `"bolditalic"`.
     */
    public static addFont(fontName: string, base64: string, fontStyle: 'normal' | 'bold' | 'italic' | 'bolditalic') {
        let font = DocController.customFonts[fontName];
        if (!font) {
            font = <any>{};
            DocController.customFonts[fontName] = font;
        }
        font[fontStyle] = base64;
        const addFontCallback: () => void = function () {
            const customFont = DocController.customFonts[fontName];
            if (!!customFont && !!customFont[fontStyle]) {
                const fontFile: string = `${fontName}-${fontStyle}.ttf`;
                this.addFileToVFS(fontFile, customFont[fontStyle]);
                this.addFont(fontFile, fontName, fontStyle);
            }
        };
        (<any>jsPDF).API.events.push(['addFonts', addFontCallback]);
    }
    public get doc(): any {
        return this._doc;
    }
    public get helperDoc(): any {
        return this._helperDoc;
    }
    public get fontName(): string {
        return this._fontName;
    }
    public set fontName(fontName: string) {
        this._fontName = fontName;
        this._doc.setFont(fontName);
        this._helperDoc.setFont(fontName);
    }
    public get fontSize(): number {
        return this._fontSize;
    }
    public set fontSize(fontSize: number) {
        this._fontSize = fontSize;
        this._doc.setFontSize(fontSize);
        this._helperDoc.setFontSize(fontSize);
    }
    private _lineHeightFactor: number;
    public get lineHeightFactor(): number {
        return this._lineHeightFactor;
    }
    public set lineHeightFactor(lineHeightFactor: number) {
        this._lineHeightFactor = lineHeightFactor;
        this._doc.setLineHeightFactor(lineHeightFactor);
        this._helperDoc.setLineHeightFactor(lineHeightFactor);
    }

    public get fontStyle(): string {
        return this._fontStyle;
    }
    public set fontStyle(fontStyle: string) {
        this._fontStyle = fontStyle;
        this._doc.setFont(this._fontName, fontStyle);
        this._helperDoc.setFont(this._fontName, fontStyle);
    }
    public measureText(text: string | LocalizableString | number = 1, style?: Readonly<Partial<ITextStyle>>): ISize {
        this.setTextStyle(style, true);
        const height: number = this._helperDoc.getLineHeight() / this._helperDoc.internal.scaleFactor;
        let width: number = 0.0;
        if (typeof text === 'number') {
            width = height * text;
        }
        else {
            text = typeof text === 'string' ? text : SurveyHelper.getLocString(text);
            width = text.split('').reduce((sm: number, cr: string) =>
                sm + this._helperDoc.getTextWidth(cr), 0.0);
        }
        this.restoreTextStyle(true);
        return {
            width: width,
            height: height
        };
    }
    /**
     * The width of one character in pixels.
     */
    public get unitWidth(): number {
        return this.measureText().width;
    }
    /**
     * The heigth of one character in pixels.
     */
    public get unitHeight(): number {
        return this.measureText().height;
    }
    public pushMargins(left?: number, right?: number): void {
        this.marginsStack.push({ left: this.margins.left, right: this.margins.right });
        if (typeof left !== 'undefined') this.margins.left = left;
        if (typeof right !== 'undefined') this.margins.right = right;
    }
    public popMargins(): void {
        const margins: IMarginLR = this.marginsStack.pop();
        this.margins.left = margins.left;
        this.margins.right = margins.right;
    }
    /**
     * The width of a PDF page in pixels.
     */
    public get paperWidth(): number {
        return this.doc.internal.pageSize.width;
    }
    /**
     * The height of a PDF page in pixels.
     */
    public get paperHeight(): number {
        return this.doc.internal.pageSize.height;
    }
    public getNumberOfPages(): number {
        return this.doc.getNumberOfPages();
    }
    public addPage(): void {
        this.doc.addPage();
    }
    public getCurrentPageIndex(): number {
        return this.doc.getCurrentPageInfo().pageNumber - 1;
    }
    public setPage(index: number): void {
        this.doc.setPage(index + 1);
    }
    private setColor(value: string, getOldColor: ()=> string, setColorFunc: (val: string) => void, gOpacityOption: string = 'opacity'): () => void {
        const { doc } = this;
        const oldColor = getOldColor();
        const { color, opacity } = SurveyHelper.parseColor(value);
        setColorFunc(color);
        let needRestoreGraphicsState = false;
        if(opacity !== undefined) {
            doc.saveGraphicsState();
            doc.setGState(new doc.GState({ [gOpacityOption]: opacity }));
            needRestoreGraphicsState = true;
        }
        return () => {
            setColorFunc(oldColor);
            if(needRestoreGraphicsState) {
                this.doc.restoreGraphicsState();
            }
        };
    }
    private drawColorRestoreCallbacks: Array<() => void> = [];
    public setDrawColor(color: string) {
        this.drawColorRestoreCallbacks.push(this.setColor(color, () => this.doc.getDrawColor(), (val) => this.doc.setDrawColor(val), 'stroke-opacity'));
    }
    public restoreDrawColor() {
        if(this.drawColorRestoreCallbacks.length > 0) {
            this.drawColorRestoreCallbacks.pop()();
        }
    }
    private fillColorRestoreCallbacks: Array<() => void> = [];
    public setFillColor(color: string) {
        this.fillColorRestoreCallbacks.push(this.setColor(color, () => this.doc.getFillColor(), (val) => this.doc.setFillColor(val)));
    }
    public restoreFillColor() {
        if(this.fillColorRestoreCallbacks.length > 0) {
            this.fillColorRestoreCallbacks.pop()();
        }
    }
    private textColorRestoreCallbacks: Array<() => void> = [];
    public setTextColor(color: string) {
        this.textColorRestoreCallbacks.push(this.setColor(color, () => this.doc.getTextColor(), (val) => this.doc.setTextColor(val)));
    }
    public restoreTextColor() {
        if(this.textColorRestoreCallbacks.length > 0) {
            this.textColorRestoreCallbacks.pop()();
        }
    }
    private textStyleRestoreCallbacks: Array<{ isHelper: boolean, callback: () => void }> = [];
    public setTextStyle(style?: ITextStyle, isHelper: boolean = false) {
        const doc = isHelper ? this.helperDoc : this.doc;
        const oldFontSize = doc.getFontSize();
        const oldFont = doc.getFont();
        const oldLineHeightFactor = doc.getLineHeightFactor();
        const fontSize = style?.fontSize ?? oldFontSize;
        const needApplyColor = style?.fontColor && !isHelper;
        doc.setFont(style?.fontName ?? oldFont.fontName, style?.fontStyle ?? oldFont.fontStyle);
        doc.setFontSize(fontSize);
        doc.setLineHeightFactor((style?.lineHeight ?? fontSize) / fontSize);
        if(needApplyColor) {
            this.setTextColor(style.fontColor);
        }
        this.textStyleRestoreCallbacks.push({ isHelper: isHelper, callback: () => {
            doc.setFont(oldFont.fontName, oldFont.fontStyle);
            doc.setFontSize(oldFontSize);
            doc.setLineHeightFactor(oldLineHeightFactor);
            if(needApplyColor) {
                this.restoreTextColor();
            }
        } });
    }
    public restoreTextStyle(isHelper: boolean = false) {
        const index = this.textStyleRestoreCallbacks.length - 1 - this.textStyleRestoreCallbacks.slice().reverse().findIndex((value) => {
            return value.isHelper === isHelper;
        });
        if(index < this.textStyleRestoreCallbacks.length) {
            this.textStyleRestoreCallbacks.splice(index, 1)[0].callback();
        }
    }

    private _AcroFormCheckBox: ({ new(): any });
    public get AcroFormCheckBox() {
        if(!this._AcroFormCheckBox) {
            this._AcroFormCheckBox = getPatchedAcroFormCheckBox(this.doc);
        }
        return this._AcroFormCheckBox;
    }
    private _AcroFormComboBox: ({ new(): any });
    public get AcroFormComboBox() {
        if(!this._AcroFormComboBox) {
            this._AcroFormComboBox = getPatchedAcroFormComboBox(this.doc);
        }
        return this._AcroFormComboBox;
    }
    private _AcroFormTextField: ({ new(): any });
    public get AcroFormTextField() {
        if(!this._AcroFormTextField) {
            this._AcroFormTextField = getPatchedAcroFormTextField(this.doc);
        }
        return this._AcroFormTextField;
    }
    private _AcroFormRadioButton: ({ new(): any });
    public get AcroFormRadioButton() {
        if(!this._AcroFormRadioButton) {
            this._AcroFormRadioButton = getPatchedAcroFormRadioButton(this.doc);
        }
        return this._AcroFormRadioButton;
    }
}

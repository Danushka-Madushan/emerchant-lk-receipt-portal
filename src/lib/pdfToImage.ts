export const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;

const ALLOWED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export interface PreparedReceipt {
  imageFile: File;
  previewUrl: string;
  sourceFileName: string;
  sourceFileType: string;
  wasPdfConverted: boolean;
}

function isPdfFile(file: File): boolean {
  return (
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf")
  );
}

function isAllowedImageFile(file: File): boolean {
  if (ALLOWED_IMAGE_MIME.has(file.type.toLowerCase())) return true;
  return /\.(jpe?g|png|webp)$/i.test(file.name);
}

async function renderPdfToFlatPng(file: File): Promise<File> {
  const { GlobalWorkerOptions, getDocument } = await import("pdfjs-dist");
  GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();

  const buffer = await file.arrayBuffer();
  const loadingTask = getDocument({ data: new Uint8Array(buffer) });
  let pdf: Awaited<typeof loadingTask.promise> | null = null;

  try {
    pdf = await loadingTask.promise;
    if (pdf.numPages < 1) {
      throw new Error("The uploaded PDF contains no pages.");
    }

    // Render page 1 (and page 2 stitched vertically if a slip spans 2 pages)
    const pagesToRender = Math.min(pdf.numPages, 2);
    const renderedCanvases: HTMLCanvasElement[] = [];

    for (let pageNumber = 1; pageNumber <= pagesToRender; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      try {
        const baseViewport = page.getViewport({ scale: 1 });
        const maxSide = Math.max(baseViewport.width, baseViewport.height, 1);
        const targetScale = Math.min(
          2.2,
          3600 / maxSide,
          Math.max(1.2, 1600 / Math.max(baseViewport.width, 1))
        );
        const viewport = page.getViewport({ scale: targetScale });

        const canvas = document.createElement("canvas");
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          throw new Error("Canvas 2D context is unavailable in this browser.");
        }

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({
          canvas,
          canvasContext: ctx,
          viewport,
        }).promise;

        renderedCanvases.push(canvas);
      } finally {
        page.cleanup();
      }
    }

    const totalWidth = Math.max(...renderedCanvases.map((c) => c.width));
    const totalHeight = renderedCanvases.reduce((sum, c) => sum + c.height, 0);

    // Ensure combined canvas stays well below OCR API's 25 MP limit
    const pixelBudgetScale =
      totalWidth * totalHeight > 16_000_000
        ? Math.sqrt(16_000_000 / (totalWidth * totalHeight))
        : 1;

    const outputCanvas = document.createElement("canvas");
    outputCanvas.width = Math.max(1, Math.round(totalWidth * pixelBudgetScale));
    outputCanvas.height = Math.max(1, Math.round(totalHeight * pixelBudgetScale));

    const outCtx = outputCanvas.getContext("2d");
    if (!outCtx) {
      throw new Error("Canvas 2D context is unavailable in this browser.");
    }
    outCtx.fillStyle = "#ffffff";
    outCtx.fillRect(0, 0, outputCanvas.width, outputCanvas.height);

    let yOffset = 0;
    for (const c of renderedCanvases) {
      const scaledW = Math.round(c.width * pixelBudgetScale);
      const scaledH = Math.round(c.height * pixelBudgetScale);
      outCtx.drawImage(c, 0, yOffset, scaledW, scaledH);
      yOffset += scaledH;
    }

    const blob = await new Promise<Blob>((resolve, reject) => {
      outputCanvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error("Could not encode PDF page as PNG image."));
        },
        "image/png",
        0.95
      );
    });

    const baseName = file.name.replace(/\.pdf$/i, "") || "receipt";
    return new File([blob], `${baseName}.png`, { type: "image/png" });
  } finally {
    if (pdf) {
      await pdf.cleanup();
    }
    await loadingTask.destroy();
  }
}

export async function prepareReceiptFile(file: File): Promise<PreparedReceipt> {
  if (file.size === 0) {
    throw new Error("The selected file is empty.");
  }
  if (file.size > MAX_RECEIPT_BYTES) {
    throw new Error("File exceeds the 10 MB maximum size limit.");
  }

  if (isPdfFile(file)) {
    const pngFile = await renderPdfToFlatPng(file);
    if (pngFile.size > MAX_RECEIPT_BYTES) {
      throw new Error(
        "Converted PDF image exceeds the 10 MB limit. Please upload a smaller PDF or screenshot."
      );
    }
    const previewUrl = URL.createObjectURL(pngFile);
    return {
      imageFile: pngFile,
      previewUrl,
      sourceFileName: file.name,
      sourceFileType: file.type || "application/pdf",
      wasPdfConverted: true,
    };
  }

  if (!isAllowedImageFile(file)) {
    throw new Error("Unsupported file format. Please upload JPG, PNG, WEBP, or PDF.");
  }

  const previewUrl = URL.createObjectURL(file);
  return {
    imageFile: file,
    previewUrl,
    sourceFileName: file.name,
    sourceFileType: file.type || "image/png",
    wasPdfConverted: false,
  };
}

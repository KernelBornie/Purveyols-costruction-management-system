import { DrawPayload, DrawingSpec } from './types';
import { RESIDENTIAL_SITE_PLAN, FOUNDATION_PLAN, TENDER_WORKFLOW_MERMAID } from './templates';

export function parseAssistantResponse(
  rawText: string,
  userPrompt: string = '',
  serverDrawing?: any
): { text: string; drawing?: DrawPayload } {
  // 1. If the server already sent a structured drawing payload
  if (serverDrawing && serverDrawing.engine) {
    return { text: rawText, drawing: serverDrawing };
  }

  // 2. Check for embedded ```drawing or JSON DrawingSpec blocks
  const drawingBlockMatch = rawText.match(/```(?:drawing|json)\s*([\s\S]*?)```/);
  if (drawingBlockMatch) {
    try {
      const parsed = JSON.parse(drawingBlockMatch[1]);
      if (parsed && (parsed.type || parsed.entities)) {
        const cleanText = rawText.replace(drawingBlockMatch[0], '').trim();
        return { text: cleanText, drawing: { engine: 'drawing', spec: parsed as DrawingSpec } };
      }
    } catch {
      // not a valid drawing JSON, continue
    }
  }

  // 3. Check for embedded ```mermaid blocks
  const mermaidMatch = rawText.match(/```mermaid\s*([\s\S]*?)```/);
  if (mermaidMatch) {
    const code = mermaidMatch[1].trim();
    const cleanText = rawText.replace(mermaidMatch[0], '').trim();
    return {
      text: cleanText,
      drawing: { engine: 'mermaid', code, title: 'Workflow & Process Flow' }
    };
  }

  // 4. Check for embedded <svg>...</svg> blocks
  const svgMatch = rawText.match(/<svg[\s\S]*?<\/svg>/);
  if (svgMatch) {
    const code = svgMatch[0].trim();
    const cleanText = rawText.replace(svgMatch[0], '').trim();
    return {
      text: cleanText,
      drawing: { engine: 'svg', code, title: 'Vector Drawing Illustration' }
    };
  }

  // 5. Intelligent intent matching for direct drawing prompts
  // If the prompt asked for drawing a site plan, foundation, or flowchart, attach the technical drawing!
  const lowerPrompt = userPrompt.toLowerCase();
  const lowerText = rawText.toLowerCase();

  if (
    lowerPrompt.includes('site plan') || 
    lowerPrompt.includes('plot plan') ||
    (lowerPrompt.includes('draw') && lowerPrompt.includes('plan')) ||
    (lowerText.includes('site plan') && (lowerText.includes('north') || lowerText.includes('setback')))
  ) {
    // Check if user specifically asked for foundation
    if (lowerPrompt.includes('foundation') || lowerPrompt.includes('footing') || lowerPrompt.includes('structural')) {
      return {
        text: rawText,
        drawing: { engine: 'drawing', spec: FOUNDATION_PLAN }
      };
    }

    // Clean out any bulky ASCII diagrams if we are attaching the vector CAD blueprint
    let sanitizedText = rawText.replace(/```(?:text|ascii)?\s*(?:▲|\+|\*|\|)[\s\S]*?```/gi, '*📐 High-Precision Vector CAD Blueprint rendered below with interactive export tools (PNG / PDF / AutoCAD DXF).*');

    return {
      text: sanitizedText,
      drawing: { engine: 'drawing', spec: RESIDENTIAL_SITE_PLAN }
    };
  }

  if (
    lowerPrompt.includes('flowchart') || 
    lowerPrompt.includes('workflow') || 
    lowerPrompt.includes('tender process') ||
    lowerPrompt.includes('procurement flow')
  ) {
    return {
      text: rawText,
      drawing: { engine: 'mermaid', code: TENDER_WORKFLOW_MERMAID, title: 'Tender & Procurement Execution Flowchart' }
    };
  }

  return { text: rawText };
}

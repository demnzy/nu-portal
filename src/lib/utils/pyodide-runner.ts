/**
 * Browser-native Python 3.12 runtime via Pyodide WebAssembly.
 * - Zero backend cost & zero server-side RCE risk
 * - Auto-loads numpy, matplotlib, pandas, scipy, sympy from imports
 * - Captures stdout, stderr, stdin (`input()`), AND renders matplotlib plots as PNG data URLs!
 */

export interface PythonRunResult {
	output: string;
	images: string[];
	error?: string;
}

let pyodidePromise: Promise<any> | null = null;

async function ensurePyodide(onStatus?: (msg: string) => void): Promise<any> {
	if (typeof window === 'undefined') {
		throw new Error('Pyodide can only run in the browser.');
	}
	if (!pyodidePromise) {
		pyodidePromise = (async () => {
			onStatus?.('Loading Python 3.12 WebAssembly runtime (first run only)...');
			if (!(window as any).loadPyodide) {
				await new Promise<void>((resolve, reject) => {
					const script = document.createElement('script');
					script.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';
					script.async = true;
					script.onload = () => resolve();
					script.onerror = () => reject(new Error('Failed to load Pyodide CDN script.'));
					document.head.appendChild(script);
				});
			}
			const py = await (window as any).loadPyodide({
				indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/'
			});
			return py;
		})();
	}
	try {
		return await pyodidePromise;
	} catch (err) {
		pyodidePromise = null;
		throw err;
	}
}

export async function runPythonInBrowser(
	code: string,
	stdinText = '',
	onStatus?: (msg: string) => void
): Promise<PythonRunResult> {
	const py = await ensurePyodide(onStatus);

	// Auto-load scientific packages (numpy, matplotlib, pandas, scipy, etc.) referenced in code
	if (/\b(numpy|matplotlib|pandas|scipy|sympy|sklearn|micropip)\b/.test(code)) {
		onStatus?.('Loading scientific packages (NumPy / Matplotlib)...');
		await py.loadPackagesFromImports(code);
	}

	onStatus?.('Executing Python...');

	py.globals.set('__nu_user_code__', code);
	py.globals.set('__nu_stdin_text__', stdinText || '');

	const runnerScript = `
import sys, io, base64, traceback

_stdout = io.StringIO()
_stderr = io.StringIO()
_stdin_lines = iter(__nu_stdin_text__.splitlines())

def _nu_input(prompt=""):
    if prompt:
        _stdout.write(str(prompt))
    try:
        return next(_stdin_lines)
    except StopIteration:
        return ""

_old_out, _old_err = sys.stdout, sys.stderr
sys.stdout, sys.stderr = _stdout, _stderr
_images = []

# Configure matplotlib headless Agg backend if imported
try:
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    plt.close("all")
    def _nu_show(*args, **kwargs):
        for fignum in plt.get_fignums():
            fig = plt.figure(fignum)
            buf = io.BytesIO()
            fig.savefig(buf, format="png", dpi=120, bbox_inches="tight")
            buf.seek(0)
            _images.append("data:image/png;base64," + base64.b64encode(buf.read()).decode("ascii"))
        plt.close("all")
    plt.show = _nu_show
except Exception:
    pass

_err_msg = ""
try:
    _ns = {"__name__": "__main__", "input": _nu_input}
    exec(compile(__nu_user_code__, "<code_lab>", "exec"), _ns)
    # Also capture any un-shown matplotlib figures automatically
    try:
        import matplotlib.pyplot as plt
        if plt.get_fignums():
            for fignum in plt.get_fignums():
                fig = plt.figure(fignum)
                buf = io.BytesIO()
                fig.savefig(buf, format="png", dpi=120, bbox_inches="tight")
                buf.seek(0)
                _images.append("data:image/png;base64," + base64.b64encode(buf.read()).decode("ascii"))
            plt.close("all")
    except Exception:
        pass
except Exception:
    _err_msg = traceback.format_exc()
finally:
    sys.stdout, sys.stderr = _old_out, _old_err

(_stdout.getvalue() + _stderr.getvalue(), _images, _err_msg)
`;

	const resProxy = await py.runPythonAsync(runnerScript);
	const [outText, imgsProxy, errText] = resProxy.toJs();
	resProxy.destroy();

	const images = Array.isArray(imgsProxy) ? imgsProxy.map(String) : [];
	const combined = [String(outText || '').trim(), String(errText || '').trim()]
		.filter(Boolean)
		.join('\n');

	return {
		output: combined || (images.length > 0 ? 'Plot rendered below.' : '(No stdout output)'),
		images,
		error: errText ? String(errText) : undefined
	};
}

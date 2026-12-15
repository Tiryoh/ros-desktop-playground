const status = document.querySelector('#status');
const output = document.querySelector('#output');
const input = document.querySelector('input');

try {
  const { createKernel } = await import('/sdk/web.mjs');
  const guest = await createKernel();
  const run = command => guest.exec('/bin/sh', ['-c', command]);
  const probe = await run('uname -srm');
  if (probe.exitCode !== 0 || !/^Linux .+ aarch64$/.test(probe.stdout.trim())) {
    throw new Error(probe.stderr || probe.stdout || 'ARM64 probe failed');
  }
  output.textContent = probe.stdout;
  status.textContent = 'Guest ready';
  input.disabled = false;
  input.focus();
  input.form.onsubmit = async event => {
    event.preventDefault();
    const command = input.value;
    input.disabled = true;
    input.value = '';
    output.append(`$ ${command}\n`);
    try {
      const result = await run(command);
      output.append(result.stdout, result.stderr);
      if (result.exitCode !== 0) output.append(`Exit: ${result.exitCode ?? `signal ${result.signal}`}\n`);
    } catch (error) {
      output.append(`${error}\n`);
    } finally {
      input.disabled = false;
      input.focus();
    }
  };
} catch (error) {
  status.textContent = 'Boot failed';
  output.textContent = String(error);
}
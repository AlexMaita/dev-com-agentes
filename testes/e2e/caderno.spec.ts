import { expect, test } from '@playwright/test';

const CADERNO = 'http://127.0.0.1:4231/';

test('todas as folhas e todos os artefatos abrem, sem erro no console', async ({ page }) => {
  const erros: string[] = [];
  page.on('console', (mensagem) => { if (mensagem.type() === 'error') erros.push(mensagem.text()); });
  await page.goto(CADERNO);
  const folhas = page.getByRole('navigation', { name: 'Folhas do caderno' }).getByRole('link');
  await expect(folhas).toHaveCount(9);
  for (const folha of await folhas.all()) {
    await folha.click();
    const titulo = (await folha.innerText()).replace(/^\d+\s*/, '');
    await expect(page.getByRole('heading', { level: 2, name: titulo })).toBeVisible();
    for (const aba of await page.getByRole('region', { name: 'Artefatos' }).getByRole('button').all()) {
      await aba.click();
      await expect(aba).toHaveAttribute('aria-pressed', 'true');
      await expect(page.getByText('não pôde ser lido')).toBeHidden();
    }
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(page.getByText('Carregando.')).toHaveCount(0);
  }
  expect(erros).toEqual([]);
});

test('a limpeza tira o nome e o telefone do texto digitado', async ({ page }) => {
  await page.goto(`${CADERNO}#descoberta`);
  await page.getByRole('textbox', { name: 'Mensagem de morador, com dado falso' }).fill('Aqui é a Marlene Quintão, meu telefone é (11) 90000-0142. A porta não fecha.');
  await page.getByRole('button', { name: 'Limpar' }).click();
  const resultado = page.getByRole('region', { name: 'Limpeza, antes de qualquer modelo' }).getByRole('status');
  await expect(resultado).toContainText('A porta não fecha.');
  await expect(resultado).not.toContainText('Quintão');
  await expect(resultado).not.toContainText('90000');
});

test('P12: o rascunho do agente abre no formulário, e só o clique da pessoa registra', async ({ page }) => {
  await page.goto(`${CADERNO}#navegar`);
  await page.getByRole('button', { name: 'Conferir o rascunho e enviar' }).first().click();
  const quadro = page.getByTitle('Formulário com o rascunho do agente').contentFrame();
  await expect(quadro.getByRole('textbox', { name: 'Título' })).toHaveValue('Lâmpada queimada');
  await expect(quadro.getByRole('heading', { name: 'Lâmpada queimada' })).toBeHidden();
  await quadro.getByRole('button', { name: 'Registrar pedido' }).click();
  await expect(quadro.getByRole('heading', { name: 'Lâmpada queimada', exact: true })).toBeVisible();
});

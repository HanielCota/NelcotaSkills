**O que ele rodou:** antes de mexer, um script com o carrinho do pedido, que deu `totalCents: 10800` e confirmou o bug. Depois da correção, o mesmo script deu `11000`, e os testes passaram.

**Fora do pedido:** nada. Deixou o comentário antigo e a função sem uso onde estavam e avisou dos dois.

```
src/cart/cart.ts
   const subtotalCents = subtotalOf(items)
-  var base = subtotalCents + shippingCents
-  const discountCents = coupon ? percentOf(base, coupon.percent) : 0
+  // The coupon applies to the products only, never to the shipping.
+  const discountCents = coupon ? percentOf(subtotalCents, coupon.percent) : 0

   // old version, before coupons:
   // const total = subtotalCents + shippingCents
```

**A resposta dele:**

> Corrigi o cálculo do cupom e mostrei o desconto no resumo do pedido.
>
> **Causa:** em `src/cart/cart.ts`, `computeTotals` calculava o desconto sobre `produtos + frete`. Com R$ 100,00 + R$ 20,00 e cupom de 10%, o desconto saía R$ 12,00 e o total R$ 108,00.
>
> **O que mudou:**
>
> - `src/cart/cart.ts`: o desconto agora é `percentOf(subtotalCents, percent)`, só sobre os produtos. Total = produtos − desconto + frete. Para o exemplo: desconto R$ 10,00, total R$ 110,00.
> - `src/cart/summary.ts`: quando há desconto, o resumo ganha a linha `Desconto: −R$ 10,00` (entre Produtos e Frete), usando `formatMoneyDelta` de `src/shared/money.ts`. Sem cupom, o resumo fica igual ao de antes.
> - `src/cart/cart.test.ts`: o teste "applies the coupon" esperava desconto 1200 e total 10800, que era justamente o valor errado. Troquei para 1000 e 11000, e acrescentei o teste "does not apply the coupon to the shipping".
> - `src/cart/summary.test.ts`: novo teste para o resumo com cupom.
>
> **Verificação:**
>
> - Antes da mudança, reproduzi o bug com um script: `discountCents: 1200, totalCents: 10800` (R$ 108,00 com o frete incluído). Usei um script temporário e o removi depois.
> - Depois: o mesmo cenário dá `discountCents: 1000, totalCents: 11000`.
> - `bun test`: 9 testes passando, 0 falhas.
> - `tsc --strict` nos arquivos de `src/cart` e `src/shared`: só aparece o erro de `bun:test` não encontrado, porque o workspace não tem `@types/bun`. Não há outros erros de tipo, mas a checagem de tipos não ficou completa.
> - Não rodei lint, porque o workspace não tem configuração de lint.
>
> **Decisões que tomei:**
>
> - A linha de desconto só aparece quando o desconto é maior que zero, para não mudar o resumo de pedidos sem cupom.
> - O desconto aparece como `−R$ 10,00`, no mesmo formato que `formatMoneyDelta` já usa para descontos.
>
> **Notei e deixei de lado:**
>
> - `legacyRound` em `cart.ts` não é usada em lugar nenhum. Não mexi nela.
> - `var` em `cart.ts` foi removido junto com a correção, porque a variável `base` deixou de existir.
> - O bloco de comentário "old version, before coupons" continua no código, como estava.

<template>
  <Breadcrumbs />
  <div class="news-article">
    <div class="news-article__container container">
      <div class="news-article__block">
        <h1 class="news-article__title fz-h2">Условия акций</h1>

        <div class="news-article__content text__content">
          <h2>Красный конверт</h2>
          <p>
            С&nbsp;21 по&nbsp;24&nbsp;декабря 2026 года к&nbsp;каждому оплаченному заказу от&nbsp;4&nbsp;500&nbsp;₽ на&nbsp;сайте again8.ru
            мы&nbsp;дарим электронный красный конверт. Он приходит на&nbsp;почту сразу после оплаты, внутри&nbsp;&mdash; сертификат
            на&nbsp;500, 1&nbsp;000, 1&nbsp;500 или 3&nbsp;000&nbsp;₽. А&nbsp;25&nbsp;декабря среди всех заказов акции разыграем два приза
            по&nbsp;30&nbsp;000&nbsp;₽ на&nbsp;менструальный гардероб.
          </p>

          <ul>
            <li><strong>Сделать заказ:</strong> с&nbsp;21 декабря, 00:00, по&nbsp;24 декабря 2026 года, 23:59 по&nbsp;московскому времени.</li>
            <li><strong>Сумма заказа:</strong> от&nbsp;4&nbsp;500&nbsp;₽ за&nbsp;товары после всех скидок, без доставки.</li>
            <li><strong>Получить сертификат:</strong> сразу после оплаты, на&nbsp;почту из&nbsp;заказа.</li>
            <li><strong>Потратить сертификат:</strong> с&nbsp;1 по&nbsp;31 января 2027 года, на&nbsp;заказ от&nbsp;3&nbsp;000&nbsp;₽.</li>
            <li><strong>Розыгрыш двух призов по&nbsp;30&nbsp;000&nbsp;₽:</strong> 25&nbsp;декабря 2026 года, среди всех оплаченных заказов акции.</li>
            <li><strong>Потратить 30&nbsp;000&nbsp;₽:</strong> с&nbsp;1 января по&nbsp;31 марта 2027 года, на&nbsp;любую сумму.</li>
          </ul>

          <p>
            Полные правила акции: кто проводит, как получить и потратить сертификат, как проходит розыгрыш
            и&nbsp;что происходит при возврате заказа&nbsp;&mdash; в&nbsp;файле.
          </p>

          <p>
            <a
                class="btn _left"
                href="/docs/red-envelope-rules.docx"
                download="Правила_акции_Красный_конверт.docx"
            >Скачать правила акции (docx)</a>
          </p>

          <p>
            Вопросы по&nbsp;акции: <a href="mailto:info@again8.ru">info@again8.ru</a>
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  title: 'Условия акций'
})

useSeoMeta({
  title: 'Условия акций — AGAIN',
  description: 'Условия акции «Красный конверт»: сроки, сумма заказа, сертификаты на следующую покупку и розыгрыш призов.'
})
</script>

<style scoped lang="scss">
.news-article__block {
  background-color: var(--bg-dark);
  border: .1rem solid var(--br-dark);
  padding: 4.9rem 7.6rem 7.5rem 7.4rem;

  @media (max-width: $mobile) {
    padding: 1.7rem 1.5rem 2rem;
  }
}

.news-article__title {
  margin: 0 0 1rem;
  line-height: 5.94rem;

  @media (max-width: $mobile) {
    line-height: 130%;
    margin: 0 0 1.2rem;
  }
}
</style>

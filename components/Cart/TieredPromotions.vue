<template>
  <!-- Ступенчатые акции: скидка растёт с количеством товаров. Считает сервер (stores/cart.js). -->
  <div v-if="cart.tieredPromotions.length" class="cart-tiers">
    <div v-for="promotion in cart.tieredPromotions" :key="promotion.id" class="cart-tiers__item">
      <div class="cart-tiers__title">{{ promotion.name }}</div>
      <div v-if="promotion.description" class="cart-tiers__text">{{ promotion.description }}</div>

      <div v-if="promotion.blocked_by_promo_code" class="cart-tiers__text">
        Акция не суммируется с промокодом. Уберите промокод, чтобы получить скидку акции.
      </div>
      <template v-else>
        <ul class="cart-tiers__list">
          <li
              v-for="tier in promotion.tiers"
              :key="tier.min_quantity"
              class="cart-tiers__tier"
              :class="{ '_active': promotion.current?.min_quantity === tier.min_quantity }"
          >
            от {{ tier.min_quantity }} шт. <strong>−{{ percent(tier.discount_percent) }}%</strong>
          </li>
        </ul>
        <div v-if="promotion.next" class="cart-tiers__text">
          Добавьте ещё {{ promotion.next.missing }} шт. — скидка на товары акции будет {{ percent(promotion.next.discount_percent) }}%
        </div>
        <div v-else class="cart-tiers__text">У вас максимальная скидка по акции</div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useCartStore } from '~/stores/cart';

const cart = useCartStore();
const percent = (value: number) => Number(value).toLocaleString('ru-RU');
</script>

<style scoped lang="scss">
.cart-tiers {
  display: flex;
  flex-direction: column;
  gap: 1.6rem;
  margin-bottom: 2.4rem;
}

.cart-tiers__title {
  font-size: 1.4rem;
  font-weight: 600;
  color: #2F2F2F;
}

.cart-tiers__text {
  margin-top: .8rem;
  font-size: 1.2rem;
  line-height: 1.4;
  color: #666;
}

.cart-tiers__list {
  display: flex;
  flex-wrap: wrap;
  gap: .8rem;
  margin-top: 1rem;
}

.cart-tiers__tier {
  padding: .6rem 1rem;
  border: .1rem solid #E5E5E5;
  border-radius: .6rem;
  font-size: 1.2rem;
  color: #2F2F2F;

  &._active {
    border-color: #2e7d32;
    background: rgba(46, 125, 50, .08);
    color: #2e7d32;
  }
}
</style>

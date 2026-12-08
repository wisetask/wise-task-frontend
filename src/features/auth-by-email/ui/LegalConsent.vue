<script setup lang="ts">
import { UiCheckbox } from "@/shared/ui";
import { PRIVACY_URL, TERMS_URL } from "../lib/legalLinks";

const agreed = defineModel<boolean>({ required: true });
</script>

<template>
  <UiCheckbox v-model="agreed" class="legal-consent" label="Я ознакомлен с документами">
    Я ознакомлен с
    <a class="legal-consent__link" :href="PRIVACY_URL" target="_blank" rel="noopener noreferrer">
      политикой конфиденциальности
    </a>
    и
    <a class="legal-consent__link" :href="TERMS_URL" target="_blank" rel="noopener noreferrer">
      правилами использования
    </a>
  </UiCheckbox>
</template>

<style scoped src="./LegalConsent.css"></style>

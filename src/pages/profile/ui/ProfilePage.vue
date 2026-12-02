<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { fullName, roleTitle, userInitials, useUserStore } from "@/entities/user";
import { ChangePasswordForm } from "@/features/change-password";
import { DeleteAccountSection } from "@/features/delete-account";
import { backdropsAllowed } from "@/shared/lib/backdrops";
import { motionAllowed } from "@/shared/lib/motion";
import { UiBadge, UiButton, UiCard } from "@/shared/ui";
import { useActivity } from "../model/useActivity";
import ActivityCalendar from "./ActivityCalendar.vue";
import ProfileBackdrop from "./ProfileBackdrop.vue";
import ProfileWheel from "./ProfileWheel.vue";
import RoleCard from "./RoleCard.vue";

const userStore = useUserStore();
const router = useRouter();

const user = computed(() => userStore.user);
const backdrops = computed(() => backdropsAllowed());
const activity = useActivity();
const activityDays = activity.days;

const name = computed(() => {
  const current = user.value;
  if (current === null) {
    return "";
  }
  return fullName(current.lastName, current.firstName, current.patronymic);
});

const initials = computed(() => {
  const current = user.value;
  if (current === null) {
    return "?";
  }
  return userInitials(current.firstName, current.lastName, current.email);
});

const SCROLL_TIME = 400;
const BREAK_TIME = 1100;
const breaking = ref(false);
const hero = ref<HTMLElement | null>(null);

function wait(time: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, time);
  });
}

async function signOut() {
  if (breaking.value) {
    return;
  }
  if (motionAllowed() && hero.value !== null) {
    hero.value.scrollIntoView({ behavior: "smooth", block: "center" });
    await wait(SCROLL_TIME);
    breaking.value = true;
    await wait(BREAK_TIME);
  }
  await userStore.logOut();
  router.push({ name: "sign-in" });
}

function onDeleted() {
  router.push("/");
}
</script>

<template>
  <div class="profile-page">
    <!-- Один корневой элемент: AppLayout оборачивает страницы в <Transition>, а он анимирует
         только элемент. Комментарий внутри: снаружи Vue тоже посчитал бы его вторым корнем. -->
    <ProfileBackdrop v-if="backdrops" />
    <main v-if="user !== null" class="profile">
      <!-- Широкий экран: слева «кто я» и всё про аккаунт, справа активность и настройки.
           Узкий: колонки исчезают (display: contents), карточки идут одна под другой по order. -->
      <aside class="profile__side">
        <section ref="hero" class="profile__hero" aria-labelledby="profile-name">
          <ProfileWheel :first-name="user.firstName" :initials="initials" :breaking="breaking" />
          <div class="profile__who">
            <UiBadge class="profile__role" size="md">{{ roleTitle(user.role) }}</UiBadge>
            <h1 id="profile-name" class="profile__name">{{ name !== "" ? name : user.email }}</h1>
            <p class="profile__email">{{ user.email }}</p>
          </div>
        </section>

        <UiCard
          class="profile__card profile__card--role"
          size="lg"
          title="Что вам доступно"
          :lead="'Роль «' + roleTitle(user.role) + '» открывает такие разделы.'"
        >
          <RoleCard :role="user.role" />
        </UiCard>
      </aside>

      <div class="profile__main">
        <UiCard
          v-if="activity.available"
          class="profile__card profile__card--activity"
          size="lg"
          title="Активность"
        >
          <ActivityCalendar :days="activityDays" :available="activity.available" />
        </UiCard>

        <UiCard
          class="profile__card profile__card--password"
          size="lg"
          title="Пароль"
          lead="Новый пароль начнёт работать сразу, текущая сессия сохранится."
        >
          <ChangePasswordForm />
        </UiCard>

        <div class="profile__account">
          <UiCard
            class="profile__card profile__card--row profile__card--sign-out"
            size="lg"
            title="Выход"
            lead="Выйти из аккаунта на этом устройстве."
          >
            <UiButton :loading="breaking" @click="signOut">Выйти</UiButton>
          </UiCard>

          <UiCard
            class="profile__card profile__card--danger"
            size="lg"
            tone="danger"
            title="Удаление аккаунта"
          >
            <DeleteAccountSection :email="user.email" @deleted="onDeleted" />
          </UiCard>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.profile-page {
  position: relative;
}

/* Над живым фоном (ProfileBackdrop лежит под страницей, z-index: 0) */
.profile {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 340px minmax(0, 1fr);
  align-items: start;
  gap: var(--space-5);
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--space-6) var(--space-5);
}

.profile__side {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

/* Правая колонка: активность во всю ширину, под ней пароль, а рядом выход и удаление */
.profile__main {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: var(--space-5);
}

.profile__card--activity {
  grid-column: 1 / -1;
}

.profile__account {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.profile__hero {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-5);
  text-align: center;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  background:
    radial-gradient(
      circle at 15% 50%,
      color-mix(in srgb, var(--color-accent) 18%, transparent),
      transparent 55%
    ),
    radial-gradient(
      circle at 95% 110%,
      color-mix(in srgb, var(--graph-active) 14%, transparent),
      transparent 50%
    ),
    var(--color-surface);
  box-shadow: var(--shadow-card);
  animation: profile-rise 480ms var(--ease-out) backwards;
}

.profile__who {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}

.profile__name {
  margin: 0;
  font-size: 26px;
  font-weight: 800;
  line-height: 1.2;
  overflow-wrap: anywhere;
}

.profile__email {
  margin: 0;
  color: var(--color-text-muted);
  overflow-wrap: anywhere;
}

/* min-width: 0 — иначе широкий календарь растягивает карточку шире экрана на телефоне */
.profile__hero {
  min-width: 0;
}

.profile__card {
  animation: profile-rise 480ms var(--ease-out) backwards;
}

.profile__card--role {
  animation-delay: 80ms;
}

.profile__card--sign-out {
  animation-delay: 140ms;
}

.profile__card--activity {
  animation-delay: 60ms;
}

.profile__card--password {
  animation-delay: 120ms;
}

.profile__card--danger {
  animation-delay: 180ms;
}

.profile__card--row {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

@keyframes profile-rise {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
}

/* Средняя ширина: одна колонка, как раньше. Колонки-обёртки исчезают, а порядок карточек
   задаёт order: сначала «кто я», потом активность, доступ, пароль, выход и удаление. */
@media (max-width: 1080px) {
  .profile {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    max-width: 760px;
    padding: var(--space-6) var(--space-4);
  }

  .profile__side,
  .profile__main,
  .profile__account {
    display: contents;
  }

  .profile__hero {
    flex-direction: row;
    gap: var(--space-6);
    padding: var(--space-5) var(--space-6);
    text-align: left;
  }

  .profile__who {
    align-items: flex-start;
  }

  .profile__name {
    font-size: 30px;
  }

  .profile__hero {
    order: 1;
  }

  .profile__card--activity {
    order: 2;
  }

  .profile__card--role {
    order: 3;
  }

  .profile__card--password {
    order: 4;
  }

  .profile__card--sign-out {
    order: 5;
  }

  .profile__card--danger {
    order: 6;
  }
}

@media (max-width: 640px) {
  .profile {
    padding: var(--space-5) var(--space-4);
  }

  .profile__hero {
    flex-direction: column;
    align-items: center;
    padding: var(--space-5) var(--space-4);
    text-align: center;
  }

  .profile__who {
    align-items: center;
  }

  .profile__name {
    font-size: 24px;
  }

  .profile__card {
    padding: var(--space-5) var(--space-4);
  }

  .profile__card--row {
    flex-direction: column;
    align-items: stretch;
  }
}

@media (prefers-reduced-motion: reduce) {
  .profile__hero,
  .profile__card {
    animation: none;
  }
}
</style>

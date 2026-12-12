<script lang="ts" setup>
    import { useNavStore } from '@/stores/nav'
    import { Icon } from '@iconify/vue'

    const nav = useNavStore()
    const colorMode = nav.colorTheme

</script>


<template>

    <!-- Toggler -->
    <div @click="colorMode.toggle()" title="Color Mode"
        class="bg-bg-3/20 group/cm hover:border-ring-4 w-11 rounded-full cursor-pointer h-5 border-2 border-ring-soft gap-1.5 flex overflow-auto relative transition-all">

        <!-- Handle -->
        <div class="h-full text-text-1 overflow-clip left-0 bg-bg-3 group-hover/cm:bg-bg-4 w-fit flex p-0.5 rounded-full aspect-square absolute items-center justify-center transition-all duration-250 ease-in-out"
            :class="{
                'translate-x-0': colorMode.mode == 'dark',
                'translate-x-6': (colorMode.mode == 'light' || colorMode.mode == 'auto')
            }">

            <!-- SUN Icon -->
            <Icon v-if="colorMode.mode == 'auto' || colorMode.mode == 'light'" icon="flowbite:sun-solid" />
            <!-- MOON Icon -->
            <Icon v-else icon="tabler:moon-filled" class="p-0.5" />

        </div>

    </div>

</template>


<style scoped></style>
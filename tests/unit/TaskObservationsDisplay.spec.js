import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import TaskDetailsModal from '@/ux/UserTest/components/UnmoderatedTestAnalytics/TaskDetailsModal.vue'

jest.mock('@/shared/composables/useDateLocale', () => ({
  useDateLocale: () => ({ intlLocale: { value: 'en-US' } }),
}))

const DataTableStub = {
  name: 'VDataTable',
  props: ['items', 'headers'],
  template: `
    <div class="v-data-table-stub">
      <div v-for="(item, index) in items" :key="index" class="row">
        <slot name="item.taskObservations" :item="item" :index="index" />
      </div>
    </div>
  `,
}

const mountModal = (userSession) =>
  mount(TaskDetailsModal, {
    props: {
      modelValue: true,
      userSession,
    },
    global: {
      mocks: { $t: (key) => key },
      stubs: {
        'v-dialog': { template: '<div><slot /></div>' },
        'v-card': { template: '<div><slot /></div>' },
        'v-card-text': { template: '<div><slot /></div>' },
        'v-card-actions': { template: '<div><slot /></div>' },
        'v-row': { template: '<div><slot /></div>' },
        'v-col': { template: '<div><slot /></div>' },
        'v-icon': true,
        'v-chip': { template: '<span class="v-chip-stub"><slot /></span>' },
        'v-btn': {
          emits: ['click'],
          template: '<button @click="$emit(\'click\')"><slot /></button>',
        },
        'v-timeline': true,
        'v-timeline-item': true,
        'v-data-table': DataTableStub,
      },
    },
  })

describe('TaskDetailsModal long task observations (#2870)', () => {
  it('renders short observations without a toggle button or chip clipping', () => {
    const wrapper = mountModal({
      fullName: 'Ana',
      tasks: {
        0: {
          taskName: 'Task 1',
          completed: true,
          taskTime: 5000,
          taskObservations: 'Short clear comment.',
        },
      },
    })

    const obs = wrapper.find('.observation-text')
    expect(obs.exists()).toBe(true)
    expect(obs.text()).toBe('Short clear comment.')
    expect(obs.classes()).not.toContain('observation-text--clamped')
    expect(wrapper.find('.observation-toggle').exists()).toBe(false)
    expect(wrapper.find('.observation-cell .v-chip-stub').exists()).toBe(false)
  })

  it('clamps long observations and lets admins expand and collapse the full text', async () => {
    const longComment = 'A'.repeat(240)
    const wrapper = mountModal({
      fullName: 'Ana',
      tasks: {
        0: {
          taskName: 'Task 1',
          completed: true,
          taskTime: 5000,
          taskObservations: longComment,
        },
      },
    })

    const obs = wrapper.find('.observation-text')
    const toggle = wrapper.find('.observation-toggle')
    expect(obs.text()).toBe(longComment)
    expect(obs.classes()).toContain('observation-text--clamped')
    expect(toggle.exists()).toBe(true)
    expect(toggle.text()).toBe('Dashboard.showMore')

    await toggle.trigger('click')
    await nextTick()
    expect(wrapper.find('.observation-text').classes()).not.toContain(
      'observation-text--clamped',
    )
    expect(wrapper.find('.observation-toggle').text()).toBe(
      'Dashboard.showLess',
    )

    await wrapper.find('.observation-toggle').trigger('click')
    await nextTick()
    expect(wrapper.find('.observation-text').classes()).toContain(
      'observation-text--clamped',
    )
    expect(wrapper.find('.observation-toggle').text()).toBe(
      'Dashboard.showMore',
    )
  })

  it('resets expanded state when switching to another participant session', async () => {
    const longComment = 'B'.repeat(200)
    const wrapper = mountModal({
      fullName: 'Ana',
      tasks: {
        0: {
          taskName: 'Task 1',
          completed: true,
          taskTime: 5000,
          taskObservations: longComment,
        },
      },
    })

    await wrapper.find('.observation-toggle').trigger('click')
    await nextTick()
    expect(wrapper.find('.observation-text').classes()).not.toContain(
      'observation-text--clamped',
    )

    await wrapper.setProps({
      userSession: {
        fullName: 'Luis',
        tasks: {
          0: {
            taskName: 'Task 1',
            completed: true,
            taskTime: 4000,
            taskObservations: 'C'.repeat(200),
          },
        },
      },
    })
    await nextTick()

    expect(wrapper.find('.observation-text').classes()).toContain(
      'observation-text--clamped',
    )
  })
})

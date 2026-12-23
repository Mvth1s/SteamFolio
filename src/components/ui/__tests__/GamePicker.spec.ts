import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import GamePicker from '../GamePicker.vue'

const games = ['Portal', 'Hades', 'Celeste'].map((name, i) => ({ appid: i + 1, name, playtime_forever: 60, img_icon_url: '' }))

async function openPicker() {
  const picker = mount(GamePicker, { props: { games, modelValue: 1 }, attachTo: document.body })
  await picker.get('button').trigger('click')
  const names = () => picker.findAll('[role="option"]').map((el) => el.text())
  return { picker, names }
}

it('liste les jeux de A à Z et filtre avec la recherche', async () => {
  const { picker, names } = await openPicker()
  expect(picker.get('button').text()).toContain('Portal')
  expect(names()).toEqual(['Celeste', 'Hades', 'Portal'])

  await picker.get('input').setValue('ha')
  expect(names()).toEqual(['Hades'])
})

it('choisit un jeu au clic et se referme', async () => {
  const { picker, names } = await openPicker()
  await picker.findAll('[role="option"]')[1]!.trigger('click')
  expect(picker.emitted('update:modelValue')).toEqual([[2]])
  expect(names()).toEqual([])
})

it('se pilote au clavier : flèches, Entrée et Échap', async () => {
  const { picker, names } = await openPicker()
  // Le jeu actuel (Portal, dernier de la liste) est déjà surligné.
  await picker.get('input').trigger('keydown', { key: 'ArrowUp' })
  await picker.get('input').trigger('keydown', { key: 'Enter' })
  expect(picker.emitted('update:modelValue')).toEqual([[2]])

  await picker.get('button').trigger('click')
  await picker.get('input').trigger('keydown', { key: 'Escape' })
  expect(names()).toEqual([])
  expect(picker.emitted('update:modelValue')).toHaveLength(1)
})

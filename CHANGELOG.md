## [1.0.7](https://github.com/dhis2/individual-data-visualizer-app/compare/v1.0.6...v1.0.7) (2026-12-22)

### Bug Fixes

* clear loading error when clicking New (DHIS2-22756) ([#572](https://github.com/dhis2/individual-data-visualizer-app/issues/572)) ([74e6c03](https://github.com/dhis2/individual-data-visualizer-app/commit/74e6c035a7602182ce9e8bdc98f413e1bb0f680e))

## [1.0.6](https://github.com/dhis2/individual-data-visualizer-app/compare/v1.0.5...v1.0.6) (2026-12-22)

### Bug Fixes

* handle empty/not empty conditions and NV text in filters (DHIS2-22629) ([#571](https://github.com/dhis2/individual-data-visualizer-app/issues/571)) ([6e750d5](https://github.com/dhis2/individual-data-visualizer-app/commit/6e750d5988a1d9f619813e637f3e46f033fe4529))

## [1.0.5](https://github.com/dhis2/individual-data-visualizer-app/compare/v1.0.4...v1.0.5) (2026-12-21)

### Bug Fixes

* show dimensions as chips in the conversion dialog ([#568](https://github.com/dhis2/individual-data-visualizer-app/issues/568)) ([c333922](https://github.com/dhis2/individual-data-visualizer-app/commit/c333922c6f0baeffccef038ee5c80e54362b793f))

## [1.0.4](https://github.com/dhis2/individual-data-visualizer-app/compare/v1.0.3...v1.0.4) (2026-12-17)

### Bug Fixes

* upgrade analytics to wrap pivot table column header labels (DHIS2-21259) ([#567](https://github.com/dhis2/individual-data-visualizer-app/issues/567)) ([2cd3ea5](https://github.com/dhis2/individual-data-visualizer-app/commit/2cd3ea5e7d33d00059bc8d8f0396f80f2862165c))

## [1.0.3](https://github.com/dhis2/individual-data-visualizer-app/compare/v1.0.2...v1.0.3) (2026-12-17)

### Bug Fixes

* convert legacy eventStatus to stage prefixed filter (DHIS2-22640) ([#565](https://github.com/dhis2/individual-data-visualizer-app/issues/565)) ([17be99f](https://github.com/dhis2/individual-data-visualizer-app/commit/17be99f7003eb7e2fb81aef07ba4febef3f943ea))

## [1.0.2](https://github.com/dhis2/individual-data-visualizer-app/compare/v1.0.1...v1.0.2) (2026-12-16)

### Bug Fixes

* reset the pivot table sort on update and fix the blank band when scrolling (DHIS2-22626, DHIS2-22527, DHIS2-22539) ([#555](https://github.com/dhis2/individual-data-visualizer-app/issues/555)) ([e5ba076](https://github.com/dhis2/individual-data-visualizer-app/commit/e5ba076d82cb5755f754bdc4661a4b7c0e745618)), references [dhis2/analytics#1887](https://github.com/dhis2/analytics/issues/1887) [dhis2/analytics#1887](https://github.com/dhis2/analytics/issues/1887)

## [1.0.1](https://github.com/dhis2/individual-data-visualizer-app/compare/v1.0.0...v1.0.1) (2026-12-10)

### Bug Fixes

* avoid grey background flash in dashboard ([#556](https://github.com/dhis2/individual-data-visualizer-app/issues/556)) ([814fac2](https://github.com/dhis2/individual-data-visualizer-app/commit/814fac2ded24d3f52af2c862204d9247c82c0567))

# [1.0.0](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.20...v1.0.0) (2026-12-10)

### chore

* release v1 ([#553](https://github.com/dhis2/individual-data-visualizer-app/issues/553)) ([0a762ec](https://github.com/dhis2/individual-data-visualizer-app/commit/0a762ec870d8b9361bde38f183a93f88b98f7023))

### BREAKING CHANGES

* first stable release of Individual Data Visualizer. It needs DHIS2 2.43.3 or later.

## [0.1.20](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.19...v0.1.20) (2026-12-10)

### Bug Fixes

* keep Line Listing visualizations safe from in-place saves in IDV (DHIS2-22682) ([#554](https://github.com/dhis2/individual-data-visualizer-app/issues/554)) ([3e2f541](https://github.com/dhis2/individual-data-visualizer-app/commit/3e2f541b61a6f88964459a3d6c05097eacafb553))

## [0.1.19](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.18...v0.1.19) (2026-12-09)

### Bug Fixes

* read program-prefixed items from Line Listing as plain items [DHIS2-22686] ([#537](https://github.com/dhis2/individual-data-visualizer-app/issues/537)) ([e1a8233](https://github.com/dhis2/individual-data-visualizer-app/commit/e1a8233867dfaff62d56d4f721116cd3e5b84993))

## [0.1.18](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.17...v0.1.18) (2026-12-09)

### Bug Fixes

* search the attributes of a tracked entity type data source (DHIS2-22702) ([#547](https://github.com/dhis2/individual-data-visualizer-app/issues/547)) ([19b454d](https://github.com/dhis2/individual-data-visualizer-app/commit/19b454dc8b5428ccb5ef8000a98d8f87eeb65894))

## [0.1.17](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.16...v0.1.17) (2026-12-09)

### Bug Fixes

* keep the org unit hierarchy sort of a Line Listing event line list (DHIS2-22683) ([#543](https://github.com/dhis2/individual-data-visualizer-app/issues/543)) ([2133f80](https://github.com/dhis2/individual-data-visualizer-app/commit/2133f80569456f835a03c78f5a12497299bd5220))

## [0.1.16](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.15...v0.1.16) (2026-12-08)

### Bug Fixes

* respect "Period types available in analytics apps" only (DHIS2-22634) ([#548](https://github.com/dhis2/individual-data-visualizer-app/issues/548)) ([21af187](https://github.com/dhis2/individual-data-visualizer-app/commit/21af187894f8b3aa5acf7c9ad7832d329753b437))

## [0.1.15](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.14...v0.1.15) (2026-12-08)

### Bug Fixes

* pass each time period item separated in trackedEntities/query [DHIS2-22699] ([#538](https://github.com/dhis2/individual-data-visualizer-app/issues/538)) ([3ed7ac0](https://github.com/dhis2/individual-data-visualizer-app/commit/3ed7ac041f81c98e60c05f9d85a54a3659ffb809))

## [0.1.14](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.13...v0.1.14) (2026-12-08)

### Bug Fixes

* **translations:** sync translations from transifex (master) ([#540](https://github.com/dhis2/individual-data-visualizer-app/issues/540)) ([1875055](https://github.com/dhis2/individual-data-visualizer-app/commit/1875055c61e698c65c4756cc562ec2adaced4e7b))

## [0.1.13](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.12...v0.1.13) (2026-12-08)

### Bug Fixes

* drop incomplete legend from visualizations on load (DHIS2-22704) ([#542](https://github.com/dhis2/individual-data-visualizer-app/issues/542)) ([212e16a](https://github.com/dhis2/individual-data-visualizer-app/commit/212e16a9c6f56f04e156cb07dd3717d5d9a942b1))

## [0.1.12](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.11...v0.1.12) (2026-12-07)

### Bug Fixes

* name the vis type in the file menu dialogs (DHIS2-22681) ([#534](https://github.com/dhis2/individual-data-visualizer-app/issues/534)) ([86ef060](https://github.com/dhis2/individual-data-visualizer-app/commit/86ef0604ef06cca8f5d22a44b2c5dd858c4deb11)), closes [dhis2/analytics#1883](https://github.com/dhis2/analytics/issues/1883)

## [0.1.11](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.10...v0.1.11) (2026-12-07)

### Bug Fixes

* allow Update for an event program that has a tracked entity type set (DHIS2-22663) ([#533](https://github.com/dhis2/individual-data-visualizer-app/issues/533)) ([905f0c8](https://github.com/dhis2/individual-data-visualizer-app/commit/905f0c8c647a38a1b5077f86c6d6ed94e04584c6))

## [0.1.10](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.9...v0.1.10) (2026-12-04)

### Bug Fixes

* add missing dimension types to sidebar [DHIS2-22669] ([#535](https://github.com/dhis2/individual-data-visualizer-app/issues/535)) ([25a4813](https://github.com/dhis2/individual-data-visualizer-app/commit/25a48134c8f3a3cdcbd9246df1d58e9bae014ca8))

## [0.1.9](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.8...v0.1.9) (2026-12-03)

### Bug Fixes

* explain why Save is disabled for a legacy visualization (DHIS2-22653) ([#531](https://github.com/dhis2/individual-data-visualizer-app/issues/531)) ([da65124](https://github.com/dhis2/individual-data-visualizer-app/commit/da651241fdb9267497e84c55d9605c2795a36f37))
* keep the grouping a pivot table shows when opening a dimension modal (DHIS2-22624) ([#530](https://github.com/dhis2/individual-data-visualizer-app/issues/530)) ([bc9737b](https://github.com/dhis2/individual-data-visualizer-app/commit/bc9737ba53ab562e41ddcc354791be33f89e6d43))

## [0.1.8](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.7...v0.1.8) (2026-12-03)

### Bug Fixes

* fetch category/category option group set by plain id ([#532](https://github.com/dhis2/individual-data-visualizer-app/issues/532)) ([5363ca8](https://github.com/dhis2/individual-data-visualizer-app/commit/5363ca837a69aaa1ca4d129b3620e815fba8e0ee))

## [0.1.7](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.6...v0.1.7) (2026-12-02)

### Bug Fixes

* sort an event line list by the org unit hierarchy column (DHIS2-22633) ([#524](https://github.com/dhis2/individual-data-visualizer-app/issues/524)) ([034b83c](https://github.com/dhis2/individual-data-visualizer-app/commit/034b83c43278c351fe270e7a841b31807c9707e0))

## [0.1.6](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.5...v0.1.6) (2026-12-02)

### Bug Fixes

* open collapsed sidebar cards and stages that have search matches (DHIS2-22648) ([#527](https://github.com/dhis2/individual-data-visualizer-app/issues/527)) ([39f45b9](https://github.com/dhis2/individual-data-visualizer-app/commit/39f45b9cb370b136009ad9703128c1188e3bd86a))
* resize the dimensions sidebar with the keyboard (DHIS2-22650) ([#529](https://github.com/dhis2/individual-data-visualizer-app/issues/529)) ([4b58b6b](https://github.com/dhis2/individual-data-visualizer-app/commit/4b58b6b1a2dcb9978f29b2daf544e6ee3e1b5df6))

## [0.1.5](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.4...v0.1.5) (2026-12-02)

### Bug Fixes

* sort PT correctly according to sortOrder\limit (DHIS2-22628) ([#523](https://github.com/dhis2/individual-data-visualizer-app/issues/523)) ([f1f905e](https://github.com/dhis2/individual-data-visualizer-app/commit/f1f905eeda74d3a9614141bb2b55409d1e5276e1))

## [0.1.4](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.3...v0.1.4) (2026-12-01)

### Bug Fixes

* disable the Update button in modals for an invalid output type (DHIS2-22627) ([#521](https://github.com/dhis2/individual-data-visualizer-app/issues/521)) ([2a9fc40](https://github.com/dhis2/individual-data-visualizer-app/commit/2a9fc40287958fc6bbb963633dd995d01d4a1292))
* open a loaded category or group set filter without crashing [DHIS2-22642] ([#522](https://github.com/dhis2/individual-data-visualizer-app/issues/522)) ([0d0cdcd](https://github.com/dhis2/individual-data-visualizer-app/commit/0d0cdcdea7b3d3b09580697ac35c423f19214820))

## [0.1.3](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.2...v0.1.3) (2026-12-01)

### Bug Fixes

* even out the spacing around the toolbar dividers ([#518](https://github.com/dhis2/individual-data-visualizer-app/issues/518)) ([e2f4481](https://github.com/dhis2/individual-data-visualizer-app/commit/e2f448171ab87205aa0bcb5dd21b459ac8c4db88))

## [0.1.2](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.1...v0.1.2) (2026-11-30)

### Bug Fixes

* keep translations when saving a visualization ([#517](https://github.com/dhis2/individual-data-visualizer-app/issues/517)) ([0fb8eb5](https://github.com/dhis2/individual-data-visualizer-app/commit/0fb8eb5b96c2dab8c208f1f8e00b64e39fd19a77))

## [0.1.1](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.1.0...v0.1.1) (2026-11-30)

### Bug Fixes

* **translations:** sync translations from transifex (master) ([#513](https://github.com/dhis2/individual-data-visualizer-app/issues/513)) ([4275879](https://github.com/dhis2/individual-data-visualizer-app/commit/4275879100fd1407a097d1e86ceb37dbabad7530))

# [0.1.0](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.0.10...v0.1.0) (2026-11-30)

### Features

* make the app available on the App Hub ([#514](https://github.com/dhis2/individual-data-visualizer-app/issues/514)) ([105fad0](https://github.com/dhis2/individual-data-visualizer-app/commit/105fad0e29eb3c12cfaca52d7823d104d0357f6a))

## [0.0.10](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.0.9...v0.0.10) (2026-11-30)

### Bug Fixes

* build the app as a core app for DHIS2 2.43 ([#515](https://github.com/dhis2/individual-data-visualizer-app/issues/515)) ([a16d5e6](https://github.com/dhis2/individual-data-visualizer-app/commit/a16d5e657af1788297b91f4f950286209c32ab45))

## [0.0.9](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.0.8...v0.0.9) (2026-11-27)

### Bug Fixes

* show the logged out screen over the whole app (DHIS2-22611) ([#510](https://github.com/dhis2/individual-data-visualizer-app/issues/510)) ([33222d4](https://github.com/dhis2/individual-data-visualizer-app/commit/33222d47b9d2c7e40292d1602d95a09e08234081))

## [0.0.8](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.0.7...v0.0.8) (2026-11-27)

### Bug Fixes

* give the app and the plugin the current user with locales Intl accepts ([#506](https://github.com/dhis2/individual-data-visualizer-app/issues/506)) ([bbbaf9d](https://github.com/dhis2/individual-data-visualizer-app/commit/bbbaf9d8fe492cbad2bbc1d567005023651249d7))
* make interpolated user-facing text work in every locale ([#497](https://github.com/dhis2/individual-data-visualizer-app/issues/497)) ([db336d4](https://github.com/dhis2/individual-data-visualizer-app/commit/db336d4b15c49ea02c51f6758fd21f7af3dbbd81))

## [0.0.7](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.0.6...v0.0.7) (2026-11-27)

### Bug Fixes

* enable hierarchy on default ou depending on output type ([#512](https://github.com/dhis2/individual-data-visualizer-app/issues/512)) ([3571ecb](https://github.com/dhis2/individual-data-visualizer-app/commit/3571ecb5a197f1baf86b3cefb9c2abbb2d6eb889))

## [0.0.6](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.0.5...v0.0.6) (2026-11-27)

### Bug Fixes

* reduce gap from 8px to 5px ([#511](https://github.com/dhis2/individual-data-visualizer-app/issues/511)) ([63f31dc](https://github.com/dhis2/individual-data-visualizer-app/commit/63f31dc959f5f11b2cad974a5f0ce3b6b0140e50))

## [0.0.5](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.0.4...v0.0.5) (2026-11-27)

### Bug Fixes

* fallback to id when period metadata is missing (DHIS2-22610) ([#508](https://github.com/dhis2/individual-data-visualizer-app/issues/508)) ([c1773e8](https://github.com/dhis2/individual-data-visualizer-app/commit/c1773e88ebdc512ab1994047764552f25879f41e))

## [0.0.4](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.0.3...v0.0.4) (2026-11-27)

### Bug Fixes

* hide "Changes not applied" after saving with an empty title (DHIS2-22607) ([#505](https://github.com/dhis2/individual-data-visualizer-app/issues/505)) ([1ee35fc](https://github.com/dhis2/individual-data-visualizer-app/commit/1ee35fca7255d6bbce71ae4b3739c5894ce2c51e))

## [0.0.3](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.0.2...v0.0.3) (2026-11-26)

### Bug Fixes

* remove unsupported aggregation types [DHIS2-22529] ([#499](https://github.com/dhis2/individual-data-visualizer-app/issues/499)) ([c257b75](https://github.com/dhis2/individual-data-visualizer-app/commit/c257b752a22a8abfb3f10311a173831b6251b13c))

## [0.0.2](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.0.1...v0.0.2) (2026-11-26)

### Bug Fixes

* disable createdBy/lastUpdatedBy in PT (DHIS2-22604) ([#504](https://github.com/dhis2/individual-data-visualizer-app/issues/504)) ([6999d2e](https://github.com/dhis2/individual-data-visualizer-app/commit/6999d2ea38a3897eae62607abbbedbbcce537568))

## [0.0.1](https://github.com/dhis2/individual-data-visualizer-app/compare/v0.0.0...v0.0.1) (2026-11-26)

### Bug Fixes

* disable Update button in modals for PT with TET outputType (DHIS2-22609) ([#503](https://github.com/dhis2/individual-data-visualizer-app/issues/503)) ([96706e5](https://github.com/dhis2/individual-data-visualizer-app/commit/96706e5da0d0b1b646bce2815ef57e9fb69754e6))

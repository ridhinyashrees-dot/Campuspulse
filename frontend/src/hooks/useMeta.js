import useApi from './useApi.js'

/** Allowed categories, locations, priorities and statuses, defined by the server. */
export default function useMeta() {
  return useApi('/meta').data
}

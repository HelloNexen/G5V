// Pause state of the live matches for the match tables, refreshed every 10 seconds while the page is visible.
export default {
  data() {
    return { livePauses: {}, livePauseTimer: null };
  },
  created() {
    this.refreshLivePauses();
    this.livePauseTimer = setInterval(() => {
      if (!document.hidden) this.refreshLivePauses();
    }, 10000);
  },
  beforeDestroy() {
    clearInterval(this.livePauseTimer);
  },
  methods: {
    async refreshLivePauses() {
      this.livePauses = await this.GetLivePauses();
    },
    livePauseOf(match) {
      return this.livePauses[match.id] || null;
    }
  }
};

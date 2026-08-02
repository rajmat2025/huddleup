module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      [
        'babel-preset-expo',
        {
          // Reanimated/worklets are not used yet; loading them crashes some Expo Go builds.
          reanimated: false,
          worklets: false,
        },
      ],
    ],
  };
};

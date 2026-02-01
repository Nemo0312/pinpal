const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const webpack = require('webpack');

module.exports = {
    entry: './index.web.js',
    output: {
        path: path.resolve(__dirname, 'dist'),
        filename: 'main.js',
    },
    module: {
        rules: [
            {
                test: /\.m?js/,
                resolve: {
                    fullySpecified: false,
                },
            },
            {
                test: /\.(js|jsx|ts|tsx)$/,
                use: {
                    loader: 'babel-loader',
                    options: {
                        babelrc: false,
                        configFile: false,
                        presets: [
                            ['@babel/preset-env', { modules: false, loose: true }],
                            ['@babel/preset-react', { runtime: 'automatic' }],
                            '@babel/preset-typescript',
                        ],
                        plugins: [
                            ['@babel/plugin-transform-class-properties', { loose: true }],
                            ['@babel/plugin-transform-private-methods', { loose: true }],
                            ['@babel/plugin-transform-private-property-in-object', { loose: true }],
                            '@babel/plugin-transform-runtime',
                            [
                                'module-resolver',
                                {
                                    root: ['./'],
                                    alias: {
                                        '@app': './app',
                                        '@src': './src',
                                    },
                                },
                            ],
                        ],
                        sourceType: 'unambiguous',
                    },
                },
                include: [
                    path.resolve(__dirname, 'app'),
                    path.resolve(__dirname, 'src'),
                    path.resolve(__dirname, 'index.web.js'),
                    path.resolve(__dirname, 'node_modules/react-native-web'),
                    path.resolve(__dirname, 'node_modules/@react-native'),
                    path.resolve(__dirname, 'node_modules/@react-navigation'),
                    path.resolve(__dirname, 'node_modules/react-native-screens'),
                    path.resolve(__dirname, 'node_modules/react-native-safe-area-context'),
                ],
            },
            {
                test: /\.(png|jpe?g|gif)$/i,
                use: ['url-loader'],
            },
        ],
    },
    resolve: {
        alias: {
            'react-native$': 'react-native-web',
            '@app': path.resolve(__dirname, 'app'),
            '@src': path.resolve(__dirname, 'src'),
        },
        extensions: ['.web.js', '.web.ts', '.web.tsx', '.js', '.ts', '.tsx', '.jsx'],
    },
    plugins: [
        new HtmlWebpackPlugin({
            template: './public/index.html',
        }),
        new webpack.ProvidePlugin({
            React: 'react',
        }),
    ],
    devServer: {
        historyApiFallback: true,
        port: 3000,
        hot: true,
    },
};

const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');

module.exports = {
    entry: './index.web.js',
    module: {
        rules: [
            {
                test: /\.(js|jsx|ts|tsx)$/,
                use: {
                    loader: 'babel-loader',
                    options: {
                        presets: ['module:metro-react-native-babel-preset'],
                    },
                },
                exclude: /node_modules\/(?!(react-native|@react-native|react-native-vector-icons)\/).*/,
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
        extensions: ['.web.js', '.js', '.ts', '.tsx', '.jsx'],
    },
    plugins: [
        new HtmlWebpackPlugin({
            template: './public/index.html',
        }),
    ],
    devServer: {
        historyApiFallback: true,
        port: 3000,
    },
};
